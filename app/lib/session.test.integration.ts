import assert from "remix/assert"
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

async function seedSession(hidden: Array<number>, secret = current, maxAge = 86400) {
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

  it("accepts the original cookie and ignores a modified signature", async () => {
    let cookie = sessionHeader(await hide(String(first)))
    assert.doesNotMatch(await feed(cookie), /Story 1\b/)
    assert.match(await feed(cookie + "x"), /Story 1\b/)
  })

  it("leaves the cookie untouched for an invalid hide", async () => {
    let response = await hide("invalid", await seedSession([first]))
    assert.equal(response.headers.get("Set-Cookie"), null)
  })

  it("ignores an expired cookie even when its signature is valid", async () => {
    let expired = await seedSession([first], current, -1)
    assert.match(await feed(expired), /Story 1\b/)
  })

  it("retains old session data and signs updates with the current secret", async () => {
    let old = await seedSession([first], previous)
    let updated = sessionHeader(await hide(String(first + 1), old))
    let signer = createCookie("__session", { secrets: [current] })
    assert.ok(await signer.parse(updated))
    let html = await feed(updated)
    assert.doesNotMatch(html, /Story [12]\b/)
    assert.match(html, /Story 3\b/)
  })

  it("evicts only the oldest ID and stays under 4096 bytes at capacity", async () => {
    let otherIds = Array.from({ length: 248 }, (_, index) => 61039008 + index)
    let full = await seedSession([first, first + 1, ...otherIds])
    let response = await hide(String(first + 2), full)
    let html = await feed(sessionHeader(response))
    assert.match(html, /Story 1\b/)
    assert.doesNotMatch(html, /Story [23]\b/)
    let header = response.headers.get("Set-Cookie")
    assert.ok(header && Buffer.byteLength(header) < 4096)
  })
})
