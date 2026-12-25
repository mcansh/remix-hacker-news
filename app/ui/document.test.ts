import * as assert from "remix/assert"
import type { TestContext } from "remix/test"
import { describe, it } from "remix/test"

import { createRouteTestRouter, testUrl } from "../../test/router.ts"
import { homeController } from "../actions/home/controller.tsx"
import { newestController } from "../actions/newest/controller.tsx"
import { routes } from "../routes.ts"

function createRouter(t: TestContext) {
  let router = createRouteTestRouter(t)
  router.map(routes.home, homeController)
  router.map(routes.newest, newestController)
  return router
}

describe("Document", () => {
  it("preserves robots, description, and canonical metadata from main", async (t) => {
    let router = createRouter(t)
    let response = await router.fetch(testUrl("/?page=2"))
    assert.equal(response.headers.get("X-Robots-Tag"), "noindex, nofollow")
    let html = await response.text()
    assert.match(html, /<title>Remix Hacker News<\/title>/)
    assert.ok(html.includes('<meta name="description" content="Hacker News made with Remix.run"'))
    assert.ok(html.includes('<meta name="robots" content="noindex, nofollow"'))
    assert.ok(html.includes('<link rel="canonical" href="https://example.test/?page=2"'))
    assert.ok(html.includes('<meta name="viewport" content="width=device-width, initial-scale=1"'))
    assert.match(html, /<a href="#main-content"[^>]*>Skip to content<\/a>/)
    assert.match(html, /<main id="main-content"/)
  })

  it("uses the route title when a feed supplies one", async (t) => {
    let router = createRouter(t)
    let html = await (await router.fetch(testUrl("/newest"))).text()
    assert.match(html, /<title>New Links \| Remix Hacker News<\/title>/)
    assert.ok(html.includes('<meta name="robots" content="noindex, nofollow"'))
  })
})
