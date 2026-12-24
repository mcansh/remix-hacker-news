import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { createRouteTestRouter, testUrl } from "../../../test/router.ts"
import { routes } from "../../routes.ts"
import { frontController } from "./controller.tsx"

describe("Past controller", () => {
  it("requests yesterday's stories in UTC and renders Algolia hits directly", async (t) => {
    t.useFakeTimers({ now: new Date("2024-03-01T00:15:00Z") })
    let router = createRouteTestRouter(t, async (url) => {
      assert.equal(
        url.searchParams.get("numericFilters"),
        "created_at_i>=1709164800,created_at_i<1709251200",
      )
      return Response.json({
        nbPages: 1,
        hits: [
          {
            objectID: "123",
            author: "ada",
            title: "Leap day",
            points: 12,
            num_comments: 3,
            created_at_i: 1709164900,
          },
        ],
      })
    })
    router.map(routes.front, frontController)
    let response = await router.fetch(testUrl("/front"))
    assert.equal(response.status, 200)
    let html = await response.text()
    assert.match(html, /href="\/item\/123"[^>]*>Leap day</)
    assert.match(html, /3 comments/)
  })

  it("rejects impossible calendar dates", async (t) => {
    let router = createRouteTestRouter(t)
    router.map(routes.front, frontController)
    let response = await router.fetch(testUrl("/front?day=2025-02-29"))
    assert.equal(response.status, 400)
  })

  it("returns a 503 page when the past feed is unavailable", async (t) => {
    let router = createRouteTestRouter(t, async () => new Response(null, { status: 503 }))
    router.map(routes.front, frontController)
    let response = await router.fetch(testUrl("/front?day=2023-01-01"))
    assert.equal(response.status, 503)
    assert.expect(await response.text()).toContain("failed to load front stories")
  })
})
