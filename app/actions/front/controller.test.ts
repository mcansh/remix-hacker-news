import assert from "remix/assert"
import { it } from "remix/test"

import { request } from "../../../test/router.ts"

it("returns a 503 page when the past feed is unavailable", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }))
  let response = await request("/front")
  assert.equal(response.status, 503)
  assert.match(await response.text(), /failed to load front stories/)
})
