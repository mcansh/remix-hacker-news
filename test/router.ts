import * as assert from "remix/assert"
import { createRouter } from "remix/router"
import type { TestContext } from "remix/test"

import { createAppMiddleware } from "../app/middleware.ts"
import { hackerNews } from "./fixtures/hacker-news.ts"

export function createRouteTestRouter(
  t: TestContext,
  fetchNews = async (url: URL) => Response.json(hackerNews(url)),
) {
  t.mock.method(globalThis, "fetch", fetchNews)
  let middleware = createAppMiddleware({
    document: {
      scriptEntry: { href: "/entry.js", importMap: { imports: {} }, preloads: [] },
      stylesheets: ["/app.css"],
    },
    sessionSecrets: ["local-test-session-secret-for-controllers"],
  })
  return createRouter({ middleware })
}

export function testUrl(path: string) {
  return new URL(path, "https://example.test")
}

export function assertRedirect(response: Response, path: string) {
  assert.equal(response.status, 302)
  let location = response.headers.get("Location")
  assert.ok(location)
  assert.equal(testUrl(location).href, testUrl(path).href)
}
