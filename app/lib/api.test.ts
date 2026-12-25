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

  it("caches only profile fields and requests compact JSON", async (t) => {
    let profile = { id: "dang", created: 1187454947, karma: 45047, about: "hello" }
    let requests: string[] = []
    t.mock.method(globalThis, "fetch", async (url: URL) => {
      requests.push(url.href)
      return Response.json({ ...profile, submitted: [1, 2, 3] })
    })
    assert.deepEqual(await api.get_user("dang"), profile)
    assert.deepEqual(await api.get_user("dang"), profile)
    assert.deepEqual(requests, ["https://hacker-news.firebaseio.com/v0/user/dang.json"])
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

describe("Firebase items", () => {
  it("narrows the same cached item independently of request order", async (t) => {
    t.mock.method(globalThis, "fetch", async (url: URL) => {
      let id = Number.parseInt(url.pathname.split("/")[3])
      return Response.json({
        id,
        type: "comment",
        parent: 10,
        time: 123,
        by: "ada",
        text: "Cached comment",
      })
    })
    assert.equal(await api.get_post(700), null)
    assert.equal((await api.get_comments([700]))[0].text, "Cached comment")
    assert.equal((await api.get_comments([701]))[0].text, "Cached comment")
    assert.equal(await api.get_post(701), null)
  })

  it("skips deleted posts and poll options and falls back to discussion for invalid links", async (t) => {
    t.mock.method(globalThis, "fetch", async (url: URL) => {
      if (url.pathname.endsWith("askstories.json")) return Response.json([710, 711, 712, 713, 714])
      let id = Number.parseInt(url.pathname.split("/")[3])
      if (id === 710) return Response.json({ id, type: "story", deleted: true, time: 123 })
      if (id === 711)
        return Response.json({ id, type: "pollopt", poll: 123, time: 123, score: 1, text: "Yes" })
      if (id === 714) return Response.json({ id, type: "story", dead: true, time: 123 })
      return Response.json({
        id,
        type: "story",
        time: 123,
        score: 1,
        by: "ada",
        title: "Post",
        url: id === 712 ? "broken" : "javascript:void(0)",
      })
    })
    let { stories } = await api.get_posts("/askstories.json")
    assert.deepEqual(
      stories.map((post) => [post.id, post.url]),
      [
        [712, undefined],
        [713, undefined],
      ],
    )
    assert.equal(await api.get_post(710), null)
    assert.equal(await api.get_post(711), null)
  })

  it("preserves live descendants of deleted comments and skips missing siblings", async (t) => {
    t.mock.method(globalThis, "fetch", async (url: URL) => {
      let id = Number.parseInt(url.pathname.split("/")[3])
      if (id === 721) return Response.json(null)
      if (id === 722) return Response.json({ id, type: "comment", deleted: true, kids: [723] })
      return Response.json({
        id,
        type: "comment",
        by: "ada",
        text: String(id),
        parent: 722,
        time: 123,
      })
    })
    let comments = await api.get_comments([720, 721, 722, 724])
    assert.deepEqual(
      comments.map((c) => c.id),
      [720, 723, 724],
    )
  })
})

describe("comment traversal", () => {
  it("fetches each ID once even when references repeat or form a cycle", async (t) => {
    let ids: number[] = []
    t.mock.method(globalThis, "fetch", async (url: URL) => {
      let id = Number.parseInt(url.pathname.split("/")[3])
      ids.push(id)
      return Response.json({
        id,
        type: "comment",
        time: 123,
        by: "ada",
        parent: 1,
        text: String(id),
        kids: id === 740 ? [741, 741] : [740],
      })
    })
    let comments = await api.get_comments([740, 740])
    assert.deepEqual(ids, [740, 741])
    assert.equal(comments.length, 1)
    assert.equal(comments[0].kids.length, 1)
    assert.deepEqual(comments[0].kids[0].kids, [])
  })
})
