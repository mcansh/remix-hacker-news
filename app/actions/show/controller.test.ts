import * as assert from "remix/assert"
import type { TestContext } from "remix/test"
import { describe, it } from "remix/test"

import { createRouteTestRouter, assertRedirect, testUrl } from "../../../test/router.ts"
import { sessionHeader } from "../../../test/session.ts"
import { routes } from "../../routes.ts"
import { showController } from "./controller.tsx"

function createRouter(t: TestContext) {
  let router = createRouteTestRouter(t)
  router.map(routes.show, showController)
  return router
}

describe("Show controller", () => {
  it("renders the show feed with hide actions", async (t) => {
    let router = createRouter(t)
    let response = await router.fetch(testUrl("/show"))
    assert.equal(response.status, 200)
    let html = await response.text()
    assert.match(html, /<title>Show \| Remix Hacker News<\/title>/)
    assert.match(html, />Story 1</)
    assert.match(html, /name="intent"[^>]*value="hide"/)
  })

  it("hides a story from later show responses in the same session", async (t) => {
    let router = createRouter(t)
    let hidden = await router.fetch(
      new Request(testUrl("/show"), {
        method: "POST",
        body: new URLSearchParams({ intent: "hide", id: "51039008" }),
      }),
    )
    assertRedirect(hidden, "/show")
    let cookie = sessionHeader(hidden)
    let html = await (
      await router.fetch(new Request(testUrl("/show"), { headers: { Cookie: cookie } }))
    ).text()
    assert.doesNotMatch(html, />Story 1</)
    assert.match(html, />Story 2</)
  })
})
