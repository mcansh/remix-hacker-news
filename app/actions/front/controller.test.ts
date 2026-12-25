import * as assert from "remix/assert"
import type { TestContext } from "remix/test"
import { describe, it } from "remix/test"

import { createRouteTestRouter, testUrl } from "../../../test/router.ts"
import { routes } from "../../routes.ts"
import { frontController } from "./controller.tsx"

function navigation(t: TestContext, today: string) {
  t.useFakeTimers({ now: new Date(`${today}T00:15:00Z`) })
  let router = createRouteTestRouter(t, async () => Response.json({ hits: [], nbPages: 0 }))
  router.map(routes.front, frontController)
  return async (day: string) => {
    let response = await router.fetch(testUrl(`/front?day=${day}`))
    assert.equal(response.status, 200)
    let html = await response.text()
    let forward = html.split(" Go forward a ")[1] ?? ""
    return Array.from(forward.matchAll(/href="\/front\?day=([\d-]+)"/g), (match) => match[1])
  }
}

describe("Past controller", () => {
  it("shows forward links only when the destination is today or earlier in UTC", async (t) => {
    let forward = navigation(t, "2025-03-15")
    assert.deepEqual(await forward("2025-03-15"), [])
    assert.deepEqual(await forward("2025-03-14"), ["2025-03-15"])
    assert.deepEqual(await forward("2025-02-16"), ["2025-02-17"])
    assert.deepEqual(await forward("2025-02-15"), ["2025-02-16", "2025-03-15"])
    assert.deepEqual(await forward("2024-03-16"), ["2024-03-17", "2024-04-16"])
    assert.deepEqual(await forward("2024-03-15"), ["2024-03-16", "2024-04-15", "2025-03-15"])
  })

  it("clamps month and year jumps to the end of February", async (t) => {
    let forward = navigation(t, "2029-02-28")
    assert.deepEqual(await forward("2029-01-31"), ["2029-02-01", "2029-02-28"])
    assert.deepEqual(await forward("2028-02-29"), ["2028-03-01", "2028-03-29", "2029-02-28"])
  })

  it("advances every month end without rolling into the wrong month", async (t) => {
    let forward = navigation(t, "2033-12-31")
    for (let month = 0; month < 24; month++) {
      let last = new Date(Date.UTC(2031, month + 1, 0))
      let day = last.toISOString().slice(0, 10)
      let links = await forward(day)
      assert.equal(links.length, 3, day)
      for (let [index, offset] of [1, 12].entries()) {
        let target = new Date(Date.UTC(2031, month + offset + 1, 0))
        target.setUTCDate(Math.min(last.getUTCDate(), target.getUTCDate()))
        assert.equal(links[index + 1], target.toISOString().slice(0, 10), day)
      }
    }
  })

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
