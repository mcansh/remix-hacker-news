import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { api } from "./api.ts"

describe("Feed pagination", () => {
  it("preserves visible rank and page boundaries for every hidden count", async (t) => {
    let ids = Array.from({ length: 67 }, (_, i) => 91000000 + ((i * 31) % 67))
    t.mock.method(globalThis, "fetch", async (url: URL) => {
      if (url.pathname === "/v0/newstories.json") return Response.json(ids)
      let id = Number.parseInt(url.pathname.split("/")[3])
      return Response.json({
        id,
        type: "story",
        title: String(id),
        by: "ada",
        time: 1700000000,
        score: 1,
      })
    })

    let removalOrder = ids.toSorted((a, b) => a - b)
    for (let count = 0; count <= ids.length; count++) {
      let hidden = removalOrder.slice(0, count)
      let visible = ids.filter((id) => !hidden.includes(id))
      let collected: number[] = []
      for (let page = 1; page <= 3; page++) {
        let { stories, has_more } = await api.get_posts("/newstories.json", hidden, page)
        for (let story of stories) {
          collected.push(story.id)
          assert.equal(story.number, collected.length)
        }
        assert.deepEqual(collected, visible.slice(0, page * 30))
        assert.equal(has_more, collected.length < visible.length)
        let cumulative = await api.get_posts("/newstories.json", hidden, page, { cumulative: true })
        assert.deepEqual(
          cumulative.stories.map((story) => story.id),
          collected,
        )
        assert.equal(cumulative.has_more, has_more)
      }
    }
  })
})
