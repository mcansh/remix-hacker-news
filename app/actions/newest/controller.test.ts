import * as assert from "remix/assert"
import type { TestContext } from "remix/test"
import { describe, it } from "remix/test"

import { createRouteTestRouter, assertRedirect, testUrl } from "../../../test/router.ts"
import { sessionHeader } from "../../../test/session.ts"
import { routes } from "../../routes.ts"
import { newestController } from "./controller.tsx"

function createRouter(t: TestContext) {
  let router = createRouteTestRouter(t)
  router.map(routes.newest, newestController)
  return router
}

describe("Newest controller", () => {
  it("renders the newest feed with hide actions", async (t) => {
    let router = createRouter(t)
    let response = await router.fetch(testUrl("/newest"))
    assert.equal(response.status, 200)
    let html = await response.text()
    assert.match(html, /<title>New Links \| Remix Hacker News<\/title>/)
    assert.match(html, />Story 1</)
    assert.match(html, /name="intent"[^>]*value="hide"/)
  })

  it("hides a story from later newest responses in the same session", async (t) => {
    let router = createRouter(t)
    let hidden = await router.fetch(
      new Request(testUrl("/newest"), {
        method: "POST",
        body: new URLSearchParams({ intent: "hide", id: "51039008" }),
      }),
    )
    assertRedirect(hidden, "/newest")
    let cookie = sessionHeader(hidden)
    let html = await (
      await router.fetch(new Request(testUrl("/newest"), { headers: { Cookie: cookie } }))
    ).text()
    assert.doesNotMatch(html, />Story 1</)
    assert.match(html, />Story 2</)
    assert.match(html, /href="\/hidden"[^>]*>hidden <span class="text-\[10px\]">\(1\)<\/span>/)
  })
})
