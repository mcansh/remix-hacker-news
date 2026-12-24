import assert from "node:assert/strict"
import { after, before, describe, it } from "node:test"

import { createWorker } from "./worker.ts"

describe("feed and item routes", () => {
  let base: URL

  let worker = createWorker()
  after(() => worker.dispose())
  before(async () => {
    base = await worker.ready
  })

  function request(path: string, options?: RequestInit) {
    return fetch(new URL(path, base), { ...options, redirect: "manual" })
  }

  async function feed(path: string, cookie?: string) {
    let response = await request(path, { headers: cookie ? { Cookie: cookie } : undefined })
    assert.equal(response.status, 200)
    return response.text()
  }

  function assertRedirect(response: Response, path: string) {
    assert.equal(response.status, 302)
    let location = response.headers.get("Location")
    assert.ok(location)
    assert.equal(new URL(location, base).href, new URL(path, base).href)
  }

  for (let path of ["/", "/ask", "/front", "/jobs", "/newest", "/show"]) {
    it(`hide returns to ${path} and filters only the submitting session`, async () => {
      let response = await request(path, {
        method: "POST",
        body: new URLSearchParams({ intent: "hide", id: "51039008" }),
      })
      assertRedirect(response, path)
      let cookie = response.headers.get("Set-Cookie")?.split(";")[0]
      assert.ok(cookie)
      let filtered = await feed(path, cookie)
      assert.doesNotMatch(filtered, /\bStory 1\b/)
      assert.match(filtered, /\bStory 31\b/)
      assert.doesNotMatch(filtered, />More</)
      assert.match(await feed(path), /\bStory 1\b/)
    })
  }

  it("shares hidden posts across feeds in the same session", async () => {
    let response = await request("/ask", {
      method: "POST",
      body: new URLSearchParams({ intent: "hide", id: "51039008" }),
    })
    let cookie = response.headers.get("Set-Cookie")?.split(";")[0]
    assert.ok(cookie)
    assert.doesNotMatch(await feed("/newest", cookie), /\bStory 1\b/)
    assert.match(await feed("/newest"), /\bStory 1\b/)
  })

  it("More appends the remaining stories and disappears on the last page", async () => {
    let first = await feed("/")
    assert.match(first, /href="\?page=2"[^>]*>More</)
    assert.doesNotMatch(first, /\bStory 31\b/)
    let second = await feed("/?page=2")
    assert.match(second, /\bStory 1\b/)
    assert.match(second, /\bStory 31\b/)
    assert.doesNotMatch(second, />More</)
  })

  it("stories without comments link to the discussion", async () => {
    assert.match(await feed("/"), /href="\/item\/51039009"[^>]*>discuss</)
  })

  it("invalid and first page parameters redirect without losing other parameters", async () => {
    for (let page of ["1", "0", "-1", "1.5", "abc", "Infinity", "999999999999999999"]) {
      assertRedirect(await request(`/?page=${page}&keep=yes`), "/?keep=yes")
    }
  })

  it("the news alias redirects to the story or home", async () => {
    assertRedirect(await request("/news?id=51039008"), "/item/51039008")
    assertRedirect(await request("/news"), "/")
  })

  it("missing stories, discussions and users return 404", async () => {
    for (let path of ["/item/999", "/item/51039008abc", "/item/999/comments", "/user/missing"]) {
      assert.equal((await request(path)).status, 404, path)
    }
  })
})
