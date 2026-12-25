import * as assert from "remix/assert"
import type { TestContext } from "remix/test"
import { describe, it } from "remix/test"

import { createRouteTestRouter, assertRedirect, testUrl } from "../../../test/router.ts"
import { sessionHeader } from "../../../test/session.ts"
import { routes } from "../../routes.ts"
import { jobsController } from "./controller.tsx"

function createRouter(t: TestContext) {
  let router = createRouteTestRouter(t)
  router.map(routes.jobs, jobsController)
  return router
}

describe("Jobs controller", () => {
  it("renders the jobs feed with hide actions", async (t) => {
    let router = createRouter(t)
    let response = await router.fetch(testUrl("/jobs"))
    assert.equal(response.status, 200)
    let html = await response.text()
    assert.match(html, /<title>Jobs \| Remix Hacker News<\/title>/)
    assert.match(html, />Story 1</)
    assert.match(html, /name="intent"[^>]*value="hide"/)
  })

  it("hides a story from later jobs responses in the same session", async (t) => {
    let router = createRouter(t)
    let hidden = await router.fetch(
      new Request(testUrl("/jobs"), {
        method: "POST",
        body: new URLSearchParams({ intent: "hide", id: "51039008" }),
      }),
    )
    assertRedirect(hidden, "/jobs")
    let cookie = sessionHeader(hidden)
    let html = await (
      await router.fetch(new Request(testUrl("/jobs"), { headers: { Cookie: cookie } }))
    ).text()
    assert.doesNotMatch(html, />Story 1</)
    assert.match(html, />Story 2</)
  })
})
