import * as assert from "remix/assert"
import { createCookie } from "remix/cookie"
import { session } from "remix/middleware/session"
import { createRouter } from "remix/router"
import { createCookieSessionStorage } from "remix/session-storage/cookie"

import { secrets } from "./worker.ts"

export function sessionHeader(response: Response) {
  let header = response.headers.get("Set-Cookie")
  assert.ok(header)
  return header.split(";")[0]
}

export async function seedSession(hidden: Array<number>, secret = secrets[0], maxAge = 2_592_000) {
  let cookie = createCookie("__session", { secrets: [secret], maxAge })
  let router = createRouter({ middleware: [session(cookie, createCookieSessionStorage())] })
  router.get("/", (context) => {
    context.session.set("hidden", hidden)
    return new Response()
  })
  return sessionHeader(await router.fetch(new Request("https://example.test/")))
}
