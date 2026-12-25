import * as assert from "remix/assert"
import type { TestContext } from "remix/test"
import { describe, it } from "remix/test"

import { createRouteTestRouter, testUrl } from "../../test/router.ts"
import { sessionHeader } from "../../test/session.ts"
import { homeController } from "../actions/home/controller.tsx"
import { newestController } from "../actions/newest/controller.tsx"
import { routes } from "../routes.ts"

function createRouter(t: TestContext) {
  let router = createRouteTestRouter(t)
  router.map(routes.home, homeController)
  router.map(routes.newest, newestController)
  router.get("/seed", (context) => {
    context.session.set("hidden", [51039008])
    return new Response()
  })
  return router
}

describe("Header", () => {
  it("marks the current feed and lists the public navigation links", async (t) => {
    let router = createRouter(t)
    let html = await (await router.fetch(testUrl("/newest"))).text()
    assert.match(html, /<span class="ml-1 font-bold">Hacker News<\/span>/)
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1)
    assert.match(html, /aria-current="page" href="\/newest"[^>]*>new</)
    assert.match(html, /href="\/front"[^>]*>past</)
    assert.match(html, /href="\/ask"[^>]*>ask</)
    assert.match(html, /href="\/show"[^>]*>show</)
    assert.match(html, /href="\/jobs"[^>]*>jobs</)
    assert.match(html, /href="\/submit"[^>]*>submit</)
    assert.match(html, /href="\/login"[^>]*>login</)
    assert.doesNotMatch(html, /href="\/hidden"/)
  })

  it("shows the hidden count after a story is stored in the session", async (t) => {
    let router = createRouter(t)
    let cookie = sessionHeader(await router.fetch(testUrl("/seed")))
    let html = await (
      await router.fetch(new Request(testUrl("/"), { headers: { Cookie: cookie } }))
    ).text()
    assert.match(html, /href="\/hidden"[^>]*>hidden <span class="text-\[10px\]">\(1\)<\/span>/)
  })
})
