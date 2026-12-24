import assert from "remix/assert"
import { after, before, describe, it } from "remix/test"

import { createWorker } from "../../test/worker.ts"

describe("feed sessions in the Worker", () => {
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
})
