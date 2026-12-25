import * as assert from "remix/assert"
import type { TestContext } from "remix/test"
import { describe, it } from "remix/test"

import { hackerNews } from "../../test/fixtures/hacker-news.ts"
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
    assertRedirect(await router.fetch(testUrl("/news?id=1e3")), "/")
  })

  it("returns 404 for missing stories and discussions", async (t) => {
    let router = createRouter(t)
    for (let path of [
      "/item/999",
      "/item/51039008abc",
      "/item/999/comments",
      "/item/0",
      "/item/1e3",
      "/item/0x10/comments",
    ]) {
      assert.equal((await router.fetch(testUrl(path))).status, 404)
    }
  })

  it("returns 404 when Firebase has no matching user", async (t) => {
    let router = createRouter(t)
    let response = await router.fetch(testUrl("/user/missing"))
    assert.equal(response.status, 404)
    assert.equal(await response.text(), "User not found")
  })

  it("renders users with no submissions", async (t) => {
    let router = createRouteTestRouter(t, async () =>
      Response.json({ id: "OBrien_1107", created: 1680191382, karma: 1 }),
    )
    router.map(routes, controller)
    let response = await router.fetch(testUrl("/user/OBrien_1107"))
    assert.equal(response.status, 200)
    let html = await response.text()
    assert.match(html, /user: OBrien_1107/)
    assert.match(html, /created: March 30, 2023/)
    assert.match(html, /karma: 1/)
  })

  it("announces the comment loading fallback", async (t) => {
    let router = createRouter(t)
    let html = await (await router.fetch(testUrl("/item/51039008"))).text()
    assert.match(html, /role="status"/)
    assert.match(html, /aria-live="polite"/)
    assert.match(html, /Loading Comments\.\.\./)
  })

  it("returns a comments fragment without the page shell", async (t) => {
    let router = createRouter(t)
    let response = await router.fetch(testUrl(routes.comments.href({ id: 51039008 })))
    assert.equal(response.status, 200)
    let fragment = await response.text()
    assert.expect(fragment).toMatch(/First comment[\s\S]*Nested reply/)
    assert.expect(fragment).toMatch(/<ul[\s\S]*<li[\s\S]*First comment/)
    assert.expect(fragment).toMatch(/<ul[\s\S]*<li[\s\S]*Nested reply/)
    assert.expect(fragment).not.toMatch(/<html|<header|Loading Comments/)
  })

  it("fetches only the first batch of root threads until the next frame is requested", async (t) => {
    let urls: string[] = []
    let router = createRouteTestRouter(t, async (url) => {
      urls.push(url.pathname)
      return Response.json(hackerNews(url))
    })
    router.map(routes, controller)
    let first = await router.fetch(testUrl("/item/800/comments"))
    let html = await first.text()
    assert.match(html, /Reply 10</)
    assert.doesNotMatch(html, /Reply 11</)
    assert.equal(urls.length, 11)
    let next = await router.fetch(testUrl("/item/800/comments?after=810"))
    assert.match(await next.text(), /Reply 11</)
    assert.equal(urls.length, 21)
  })

  it("rejects invalid or unrelated comment cursors", async (t) => {
    let router = createRouter(t)
    let malformed = await router.fetch(testUrl("/item/51039008/comments?after=1.5"))
    let unrelated = await router.fetch(testUrl("/item/51039008/comments?after=999"))
    assert.equal(malformed.status, 400)
    assert.equal(unrelated.status, 404)
  })

  it("gives login and submit unique document titles", async (t) => {
    let router = createRouter(t)
    let login = await router.fetch(testUrl("/login"))
    assert.equal(login.status, 404)
    assert.match(await login.text(), /<title>Login \| Remix Hacker News<\/title>/)
    let submit = await router.fetch(testUrl("/submit"))
    assert.equal(submit.status, 200)
    assert.match(await submit.text(), /<title>Submit \| Remix Hacker News<\/title>/)
  })

  it("renders the user profile with the configured document assets", async (t) => {
    let router = createRouter(t)
    let response = await router.fetch(testUrl(routes.user.href({ username: "ada" })))
    assert.equal(response.status, 200)
    let html = await response.text()
    assert.expect(html).toContain("<title>ada | Remix Hacker News</title>")
    assert.expect(html).toContain("<h1>user: ada</h1>")
    assert.expect(html).toContain("karma: 42")
    assert.expect(html).toContain("<p>hi</p>")
    assert.expect(html).toMatch(/<link [^>]*href="\/favicon.svg"[^>]*rel="icon"/)
    assert.expect(html).toContain('href="/app.css"')
    assert.expect(html).toContain('src="/entry.js"')
  })
})
