import * as assert from "remix/assert"
import type { TestContext } from "remix/test"
import { describe, it } from "remix/test"

import { createRouteTestRouter, assertRedirect, testUrl } from "../../test/router.ts"
import { routes } from "../routes.ts"
import { controller } from "./controller.tsx"

function createRouter(t: TestContext) {
  let router = createRouteTestRouter(t)
  router.map(routes, controller)
  return router
}

describe("Root controller", () => {
  it("redirects the news alias to the story or home", async (t) => {
    let router = createRouter(t)
    assertRedirect(await router.fetch(testUrl("/news?id=51039008")), "/item/51039008")
    assertRedirect(await router.fetch(testUrl("/news")), "/")
  })

  it("returns 404 for missing stories, discussions and users", async (t) => {
    let router = createRouter(t)
    for (let path of ["/item/999", "/item/51039008abc", "/item/999/comments", "/user/missing"]) {
      assert.equal((await router.fetch(testUrl(path))).status, 404)
    }
  })

  it("returns a comments fragment without the page shell", async (t) => {
    let router = createRouter(t)
    let response = await router.fetch(testUrl(routes.comments.href({ id: 51039008 })))
    assert.equal(response.status, 200)
    let fragment = await response.text()
    assert.expect(fragment).toMatch(/First comment[\s\S]*Nested reply/)
    assert.expect(fragment).not.toMatch(/<html|<header|Loading Comments/)
  })

  it("renders the user profile with the configured document assets", async (t) => {
    let router = createRouter(t)
    let response = await router.fetch(testUrl(routes.user.href({ username: "ada" })))
    assert.equal(response.status, 200)
    let html = await response.text()
    assert.expect(html).toContain("user: ada")
    assert.expect(html).toContain("karma: 42")
    assert.expect(html).toMatch(/<link [^>]*href="\/favicon.svg"[^>]*rel="icon"/)
    assert.expect(html).toContain('href="/app.css"')
    assert.expect(html).toContain('src="/entry.js"')
  })
})
