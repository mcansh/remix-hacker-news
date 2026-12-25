import * as assert from "remix/assert"
import type { TestContext } from "remix/test"
import { describe, it } from "remix/test"

import { createRouteTestRouter, assertRedirect, testUrl } from "../../../test/router.ts"
import { sessionHeader } from "../../../test/session.ts"
import { routes } from "../../routes.ts"
import { homeController } from "./controller.tsx"

function createRouter(t: TestContext) {
  let router = createRouteTestRouter(t)
  router.map(routes.home, homeController)
  return router
}

describe("Home controller", () => {
  it("discourages indexing and preserves the canonical page URL", async (t) => {
    let router = createRouter(t)
    let response = await router.fetch(testUrl("/?page=2"))
    assert.equal(response.headers.get("X-Robots-Tag"), "noindex, nofollow")
    let html = await response.text()
    assert.match(html, /<title>Remix Hacker News<\/title>/)
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1)
    assert.match(html, /<h1 class="sr-only">Top stories<\/h1>/)
    assert.ok(html.includes('<meta name="robots" content="noindex, nofollow"'))
    assert.ok(html.includes('<meta name="description" content="Hacker News made with Remix.run"'))
    assert.ok(html.includes('<link rel="canonical" href="https://example.test/?page=2"'))
  })

  it("appends the remaining stories and hides More on the last page", async (t) => {
    let router = createRouter(t)
    let first = await router.fetch(testUrl("/"))
    assert.equal(first.status, 200)
    let html = await first.text()
    assert.expect(html).toMatch(/href="\?page=2"[^>]*>More</)
    assert.expect(html).not.toMatch(/\bStory 31\b/)
    let second = await router.fetch(testUrl("/?page=2"))
    assert.equal(second.status, 200)
    let last = await second.text()
    assert.expect(last).toMatch(/\bStory 1\b/)
    assert.expect(last).toContain("Story 31")
    assert.expect(last).not.toContain(">More<")
  })

  it("links stories without comments to the discussion", async (t) => {
    let router = createRouter(t)
    let response = await router.fetch(testUrl("/"))
    assert.expect(await response.text()).toMatch(/href="\/item\/51039009"[^>]*>discuss</)
  })

  it("redirects invalid and first pages without losing other parameters", async (t) => {
    let router = createRouter(t)
    for (let page of ["1", "0", "-1", "1.5", "abc", "Infinity", "999999999999999999"]) {
      assertRedirect(await router.fetch(testUrl(`/?page=${page}&keep=yes`)), "/?keep=yes")
    }
  })

  it("hides a story from later home responses in the same session", async (t) => {
    let router = createRouter(t)
    let hidden = await router.fetch(
      new Request(testUrl("/"), {
        method: "POST",
        body: new URLSearchParams({ intent: "hide", id: "51039008" }),
      }),
    )
    assertRedirect(hidden, "/")
    let cookie = sessionHeader(hidden)
    let html = await (
      await router.fetch(new Request(testUrl("/"), { headers: { Cookie: cookie } }))
    ).text()
    assert.doesNotMatch(html, />Story 1</)
    assert.match(html, />Story 2</)
    assert.match(html, /name="intent"[^>]*value="hide"/)
  })
})
