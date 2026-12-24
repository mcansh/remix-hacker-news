import * as assert from "remix/assert"
import { ValidationError } from "remix/data-schema"
import { describe, it } from "remix/test"

import { hackerNews } from "../../test/fixtures/hacker-news.ts"
import { api } from "./api.ts"

async function fetchFixture(url: URL) {
  return Response.json(hackerNews(url))
}

describe("Hacker News API", () => {
  it("numbers stories across pages and stops at the last visible story", async (t) => {
    t.mock.method(globalThis, "fetch", fetchFixture)

    let first = await api.get_posts("/topstories.json")
    assert.equal(first.stories.length, 30)
    assert.equal(first.stories[0].number, 1)
    assert.equal(first.stories[29].number, 30)
    assert.equal(first.has_more, true)

    let second = await api.get_posts("/topstories.json", [], 2)
    assert.deepEqual(
      second.stories.map((story) => story.number),
      [31],
    )
    assert.equal(second.has_more, false)

    let combined = await api.get_posts("/topstories.json", [], 2, { cumulative: true })
    assert.deepEqual(
      combined.stories.map((story) => story.id),
      Array.from({ length: 31 }, (_, index) => 51039008 + index),
    )
    assert.equal(combined.has_more, false)
  })

  it("fills the page after hiding a story and drops the empty next page", async (t) => {
    t.mock.method(globalThis, "fetch", fetchFixture)
    let feed = await api.get_posts("/topstories.json", [51039008])
    assert.equal(feed.stories.length, 30)
    assert.equal(feed.stories[0].id, 51039009)
    assert.equal(feed.stories[0].number, 1)
    assert.equal(feed.stories[29].id, 51039038)
    assert.equal(feed.has_more, false)
  })

  it("defaults missing user submissions to an empty list", async (t) => {
    t.mock.method(globalThis, "fetch", async () =>
      Response.json({ id: "new", created: 1680191382, karma: 1 }),
    )
    let result = await api.get_user("new")
    assert.deepEqual(result?.user.submitted, [])
  })

  it("preserves submitted IDs for existing users", async (t) => {
    t.mock.method(globalThis, "fetch", async () =>
      Response.json({ id: "dang", created: 1187454947, karma: 45047, submitted: [1, 2, 3] }),
    )
    let result = await api.get_user("dang")
    assert.deepEqual(result?.user.submitted, [1, 2, 3])
  })

  it("returns null for missing stories and users", async (t) => {
    t.mock.method(globalThis, "fetch", async () => Response.json(null))
    assert.equal(await api.get_post(100), null)
    assert.equal(await api.get_user("missing"), null)
  })

  it("rejects malformed stories and users", async (t) => {
    t.mock.method(globalThis, "fetch", async () => Response.json({ id: "wrong" }))
    await assert.expect(api.get_post(999)).rejects.toThrow(ValidationError)
    await assert.expect(api.get_user("malformed")).rejects.toThrow(ValidationError)
  })

  it("preserves nested replies and skips deleted comments", async (t) => {
    t.mock.method(globalThis, "fetch", fetchFixture)
    let story = await api.get_post(51039008)
    assert.ok(story)
    let comments = await api.get_comments(story.kids)
    assert.deepEqual(
      comments.map((comment) => comment.text),
      ["First comment"],
    )
    assert.deepEqual(
      comments[0].kids.map((reply) => reply.text),
      ["Nested reply"],
    )
  })
})
