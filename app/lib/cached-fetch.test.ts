import * as assert from "remix/assert"
import * as s from "remix/data-schema"
import { describe, it } from "remix/test"

import { cachedFetch } from "./cached-fetch.ts"

const StorySchema = s.object({
  id: s.number(),
  title: s.string(),
})

describe("cachedFetch", () => {
  it("parses a successful response and reuses the cached value", async (t) => {
    let requests = 0
    t.mock.method(globalThis, "fetch", async () => {
      requests += 1
      return Response.json({ id: 1, title: "Cached story" })
    })

    let url = new URL("https://example.test/cached-fetch/reuse")
    assert.deepEqual(await cachedFetch(url, StorySchema), { id: 1, title: "Cached story" })
    assert.deepEqual(await cachedFetch(url, StorySchema), { id: 1, title: "Cached story" })
    assert.equal(requests, 1)
  })

  it("rejects HTTP errors and payloads that fail the schema", async (t) => {
    t.mock.method(globalThis, "fetch", async (url: URL) => {
      if (url.pathname.endsWith("/missing")) return new Response(null, { status: 503 })
      return Response.json({ id: "nope" })
    })

    await assert.rejects(() =>
      cachedFetch(new URL("https://example.test/cached-fetch/missing"), StorySchema),
    )
    await assert.rejects(() =>
      cachedFetch(new URL("https://example.test/cached-fetch/invalid"), StorySchema),
    )
  })
})
