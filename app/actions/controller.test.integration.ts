import * as assert from "remix/assert"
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

  async function hide(path: string) {
    let response = await request(path, {
      method: "POST",
      body: new URLSearchParams({ intent: "hide", id: "51039008" }),
    })
    assertRedirect(response, path)
    let cookie = response.headers.get("Set-Cookie")?.split(";")[0]
    assert.ok(cookie)
    return cookie
  }

  async function checkSessionIsolation(path: string) {
    let cookie = await hide(path)
    let filtered = await feed(path, cookie)
    assert.expect(filtered).not.toMatch(/\bStory 1\b/)
    assert.expect(filtered).toMatch(/\bStory 31\b/)
    assert.expect(filtered).not.toMatch(/>More</)
    assert.expect(await feed(path)).toMatch(/\bStory 1\b/)
  }

  it("returns to Home and hides the story only in the submitting session", () =>
    checkSessionIsolation("/"))
  it("returns to Ask and hides the story only in the submitting session", () =>
    checkSessionIsolation("/ask"))
  it("returns to Past and hides the story only in the submitting session", () =>
    checkSessionIsolation("/front?day=2024-02-29"))
  it("returns to Jobs and hides the story only in the submitting session", () =>
    checkSessionIsolation("/jobs"))
  it("returns to Newest and hides the story only in the submitting session", () =>
    checkSessionIsolation("/newest"))
  it("returns to Show and hides the story only in the submitting session", () =>
    checkSessionIsolation("/show"))

  it("shares hidden posts across feeds in the same session", async () => {
    let cookie = await hide("/ask")
    assert.expect(await feed("/newest", cookie)).not.toMatch(/\bStory 1\b/)
    assert.expect(await feed("/newest")).toMatch(/\bStory 1\b/)
  })
})
