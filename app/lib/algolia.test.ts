import * as assert from "remix/assert"
import { ValidationError } from "remix/data-schema"
import { describe, it } from "remix/test"

import { getPastStories } from "./algolia.ts"

function story(id: number) {
  return {
    objectID: String(id),
    title: `Story ${id}`,
    author: "ada",
    created_at_i: 1735689600,
    points: 42,
    num_comments: 0,
  }
}

describe("Algolia Past feed", () => {
  it("requests one UTC day and maps ranked results directly to feed rows", async (t) => {
    t.mock.method(globalThis, "fetch", async (url: URL) => {
      assert.equal(url.origin + url.pathname, "https://hn.algolia.com/api/v1/search")
      assert.equal(url.searchParams.get("tags"), "story")
      assert.equal(
        url.searchParams.get("numericFilters"),
        "created_at_i>=1735689600,created_at_i<1735776000",
      )
      assert.equal(url.searchParams.get("hitsPerPage"), "30")
      assert.equal(url.searchParams.get("page"), "0")
      return Response.json({
        hits: [
          { ...story(6), url: "https://example.com/post" },
          { ...story(1), url: null },
          story(4),
          { ...story(2), url: "javascript:void(0)" },
        ],
        nbPages: 1,
      })
    })
    let rows = await getPastStories("2025-01-01", [])
    assert.deepEqual(
      rows.map((row) => [row.id, row.url]),
      [
        [6, "https://example.com/post"],
        [1, undefined],
        [4, undefined],
        [2, undefined],
      ],
    )
    assert.equal(rows[0].by, "ada")
    assert.equal(rows[0].score, 42)
    assert.equal(rows[0].descendants, 0)
    assert.equal(rows[0].time, 1735689600)
  })

  it("backfills hidden stories without changing another session's ranking", async (t) => {
    t.mock.method(globalThis, "fetch", async (url: URL) => {
      let page = Number(url.searchParams.get("page"))
      return Response.json({
        hits: Array.from({ length: 30 }, (_, i) => story(page * 30 + i + 1)),
        nbPages: 2,
      })
    })
    let filtered = await getPastStories("2025-01-02", [1, 2])
    assert.equal(filtered.length, 30)
    assert.equal(filtered[0].id, 3)
    assert.equal(filtered[0].number, 1)
    assert.equal(filtered[29].id, 32)
    assert.equal(filtered[29].number, 30)
    let original = await getPastStories("2025-01-02", [])
    assert.equal(original[0].id, 1)
    assert.equal(original[29].id, 30)
  })

  it("rejects invalid page counts", async (t) => {
    t.mock.method(globalThis, "fetch", async () => Response.json({ hits: [], nbPages: -1 }))
    await assert.rejects(getPastStories("2025-01-04", []), ValidationError)
  })

  it("rejects invalid story IDs before creating item links", async (t) => {
    t.mock.method(globalThis, "fetch", async () =>
      Response.json({ hits: [{ ...story(1), objectID: "1abc" }], nbPages: 1 }),
    )
    await assert.rejects(getPastStories("2025-01-03", []), ValidationError)
  })
})
