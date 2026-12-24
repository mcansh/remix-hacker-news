import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { createRouteTestRouter, testUrl } from "../../../test/router.ts"
import { routes } from "../../routes.ts"
import { frontController } from "./controller.tsx"

describe("Past controller", () => {
  it("returns a 503 page when the past feed is unavailable", async (t) => {
    let router = createRouteTestRouter(t, async () => new Response(null, { status: 503 }))
    router.map(routes.front, frontController)
    let response = await router.fetch(testUrl(routes.front.index.href()))
    assert.equal(response.status, 503)
    assert.expect(await response.text()).toContain("failed to load front stories")
  })
})
