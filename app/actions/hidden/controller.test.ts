import * as assert from "remix/assert"
import type { TestContext } from "remix/test"
import { describe, it } from "remix/test"

import { assertRedirect, createRouteTestRouter, testUrl } from "../../../test/router.ts"
import { sessionHeader } from "../../../test/session.ts"
import { routes } from "../../routes.ts"
import { hiddenController } from "./controller.tsx"

async function hiddenSession(t: TestContext, ids: number[], fetchStory: (id: number) => Response) {
  let router = createRouteTestRouter(t, async (url) => {
    let id = Number.parseInt(url.pathname.split("/")[3])
    return fetchStory(id)
  })
  router.map(routes.hidden, hiddenController)
  router.get("/seed", (context) => {
    context.session.set("hidden", ids)
    context.session.set("other", "preserved")
    return new Response()
  })
  router.get("/session", (context) =>
    Response.json({
      hidden: context.session.get("hidden"),
      other: context.session.get("other"),
    }),
  )
  let cookie = sessionHeader(await router.fetch(testUrl("/seed")))
  return async (path: string, form?: Record<string, string>) => {
    let response = await router.fetch(
      new Request(testUrl(path), {
        method: form ? "POST" : "GET",
        headers: { Cookie: cookie },
        body: form ? new URLSearchParams(form) : undefined,
      }),
    )
    if (response.headers.has("Set-Cookie")) cookie = sessionHeader(response)
    return response
  }
}

function story(id: number) {
  return Response.json({
    id,
    type: "story",
    by: "ada",
    title: `Post ${id}`,
    score: 1,
    time: 1700000000,
  })
}

describe("Hidden controller", () => {
  it("fetches only the current 30 IDs, newest first, and returns to the previous page when the last row is removed", async (t) => {
    let ids = Array.from({ length: 31 }, (_, i) => 9000 + i)
    let requests: number[] = []
    let request = await hiddenSession(t, ids, (id) => {
      requests.push(id)
      return story(id)
    })
    let first = await (await request("/hidden")).text()
    assert.equal(requests.length, 30)
    assert.ok(!requests.includes(9000))
    assert.deepEqual(
      Array.from(first.matchAll(/>Post (\d+)</g), (match) => Number(match[1])),
      ids.toReversed().slice(0, 30),
    )
    assert.match(first, /href="\/hidden\?page=2"[^>]*>More</)
    let second = await (await request("/hidden?page=2")).text()
    assert.equal(requests.length, 31)
    assert.match(second, />Post 9000</)
    assert.match(second, /href="\/hidden"[^>]*>Previous</)
    assert.doesNotMatch(second, />More</)
    assertRedirect(await request("/hidden?page=2", { intent: "unhide", id: "9000" }), "/hidden")
    assert.deepEqual(await (await request("/session")).json(), {
      hidden: ids.slice(1),
      other: "preserved",
    })
  })

  it("keeps older stories reachable when a deleted item shifts the page boundary", async (t) => {
    let ids = Array.from({ length: 31 }, (_, i) => 9300 + i)
    let request = await hiddenSession(t, ids, (id) =>
      id === 9329 ? Response.json(null) : story(id),
    )
    assertRedirect(await request("/hidden"), "/hidden")
    let html = await (await request("/hidden")).text()
    assert.match(html, />Post 9300</)
    assert.doesNotMatch(html, />More</)
  })

  it("prunes missing and deleted items while retaining temporary failures for retry", async (t) => {
    let retry = false
    let request = await hiddenSession(t, [9101, 9102, 9103, 9104, 9105], (id) => {
      if (id === 9101) return Response.json(null)
      if (id === 9102) return Response.json({ id, type: "story", deleted: true })
      if (id === 9103) return new Response(null, { status: 404 })
      if (id === 9104 && !retry) return new Response(null, { status: 503 })
      return story(id)
    })
    let html = await (await request("/hidden")).text()
    assert.match(html, /Post 9105/)
    assert.match(html, /Try again/)
    assert.match(html, /\(2\)/)
    assert.deepEqual(await (await request("/session")).json(), {
      hidden: [9104, 9105],
      other: "preserved",
    })
    retry = true
    let retried = await (await request("/hidden")).text()
    assert.match(retried, /Post 9105[\s\S]*Post 9104/)
    assert.doesNotMatch(retried, /Try again/)
  })

  it("clears only hidden IDs and rejects malformed unhide submissions", async (t) => {
    let request = await hiddenSession(t, [9201, 9202], story)
    await request("/hidden", { intent: "unhide", id: "-1" })
    assert.deepEqual(await (await request("/session")).json(), {
      hidden: [9201, 9202],
      other: "preserved",
    })
    assertRedirect(await request("/hidden", { intent: "clear" }), "/hidden")
    assert.deepEqual(await (await request("/session")).json(), { other: "preserved" })
  })
})
