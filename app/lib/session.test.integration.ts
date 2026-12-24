import * as assert from "remix/assert"
import { createCookie } from "remix/cookie"
import { session } from "remix/middleware/session"
import { createRouter } from "remix/router"
import { createCookieSessionStorage } from "remix/session-storage/cookie"
import { after, before, describe, it } from "remix/test"

import { secrets, createWorker } from "../../test/worker.ts"

const [current, previous] = secrets
const first = 51039008

function sessionHeader(response: Response) {
  let header = response.headers.get("Set-Cookie")
  assert.ok(header)
  return header.split(";")[0]
}

async function seedSession(hidden: Array<number>, secret = current, maxAge = 2_592_000) {
  let cookie = createCookie("__session", { secrets: [secret], maxAge })
  let router = createRouter({ middleware: [session(cookie, createCookieSessionStorage())] })
  router.get("/", (context) => {
    context.session.set("hidden", hidden)
    return new Response()
  })
  return sessionHeader(await router.fetch(new Request("https://example.test/")))
}

describe("signed session cookies", () => {
  let worker = createWorker()
  after(() => worker.dispose())
  let base: URL
  before(async () => {
    base = await worker.ready
  })

  async function hide(id: string, cookie = "") {
    let response = await fetch(base, {
      method: "POST",
      body: new URLSearchParams({ intent: "hide", id }),
      headers: { Cookie: cookie },
      redirect: "manual",
    })
    assert.equal(response.status, 302)
    return response
  }

  async function feed(cookie: string) {
    let response = await fetch(base, { headers: { Cookie: cookie } })
    assert.equal(response.status, 200)
    return response.text()
  }

  it("keeps hidden posts for 30 days", async () => {
    let response = await hide(String(first))
    let header = response.headers.get("Set-Cookie")
    assert.ok(header)
    assert.match(header, /; Max-Age=2592000(?:;|$)/i)
  })

  it("accepts the original cookie and ignores a modified signature", async () => {
    let cookie = sessionHeader(await hide(String(first)))
    assert.expect(await feed(cookie)).not.toMatch(/Story 1\b/)
    assert.expect(await feed(cookie + "x")).toMatch(/Story 1\b/)
  })

  it("leaves the cookie untouched for invalid story IDs", async () => {
    let cookie = await seedSession([first])
    for (let id of ["", "invalid", "0", "-1", "1.5", "1e3", "0x10", "9007199254740993"]) {
      let response = await hide(id, cookie)
      assert.equal(response.headers.get("Set-Cookie"), null, id)
    }
  })

  it("ignores an expired cookie even when its signature is valid", async () => {
    let expired = await seedSession([first], current, -1)
    assert.expect(await feed(expired)).toMatch(/Story 1\b/)
  })

  it("retains old session data and signs updates with the current secret", async () => {
    let old = await seedSession([first], previous)
    let updated = sessionHeader(await hide(String(first + 1), old))
    let signer = createCookie("__session", { secrets: [current] })
    assert.expect(await signer.parse(updated)).toBeTruthy()
    let html = await feed(updated)
    assert.expect(html).not.toMatch(/Story [12]\b/)
    assert.expect(html).toMatch(/Story 3\b/)
  })

  it("evicts only the oldest ID and stays under 4096 bytes for mixed ID widths", async () => {
    for (let longCount of [0, 50, 100, 145]) {
      let wide = Array.from({ length: longCount }, (_, i) => Number.MAX_SAFE_INTEGER - i)
      let hidden = [first, first + 1, ...wide]
      while (hidden.length < 250) {
        let next = [...hidden, 61039008 + hidden.length]
        if (JSON.stringify(next).length > 2500) break
        hidden = next
      }

      let response = await hide(String(first + 2), await seedSession(hidden))
      let header = response.headers.get("Set-Cookie")
      assert.ok(header)
      assert.ok(Buffer.byteLength(header) < 4096)
      let html = await feed(sessionHeader(response))
      assert.match(html, /Story 1\b/)
      assert.doesNotMatch(html, /Story [23]\b/)
    }
  })
})
