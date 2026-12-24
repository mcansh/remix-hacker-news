import { registerHooks } from "node:module"

import assert from "remix/assert"
import { after, mock } from "remix/test"

import { hackerNews } from "./fixtures/hacker-news.ts"

const base = "https://example.test"
const runtime = new URL("./fixtures/runtime.ts", import.meta.url)
const assets = new URL("../app/assets.ts", import.meta.url)
const favicon = new URL("../public/favicon.svg", import.meta.url)

async function loadRouter() {
  let hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier === "cloudflare:workers") return next(runtime.href, context)
      if (specifier.startsWith(".") && context.parentURL) {
        let url = new URL(specifier, context.parentURL)
        if (url.href === assets.href || url.href === favicon.href)
          return next(runtime.href, context)
      }
      return next(specifier, context)
    },
  })
  try {
    return (await import("../app/router.ts")).router
  } finally {
    hooks.deregister()
  }
}

const router = await loadRouter()
const fetchMock = mock.method(globalThis, "fetch", async (url: URL) =>
  Response.json(hackerNews(url)),
)
after(() => fetchMock.mock.restore())

export function request(path: string, options?: RequestInit) {
  return router.fetch(new Request(new URL(path, base), options))
}

export function assertRedirect(response: Response, path: string) {
  assert.equal(response.status, 302)
  let location = response.headers.get("Location")
  assert.ok(location)
  assert.equal(new URL(location, base).href, new URL(path, base).href)
}
