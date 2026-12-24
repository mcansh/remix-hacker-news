import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { addHiddenPost } from "./hidden-posts.ts"

describe("addHiddenPost", () => {
  let ids = Array.from({ length: 252 }, (_, index) => 51039008 + index)

  it("keeps every post through the 250th hide", () => {
    assert.deepEqual(addHiddenPost(ids.slice(0, 249), ids[249]), ids.slice(0, 250))
  })

  it("evicts only the oldest post on each subsequent hide", () => {
    let hidden = addHiddenPost(ids.slice(0, 250), ids[250])
    assert.deepEqual(hidden, ids.slice(1, 251))
    assert.deepEqual(addHiddenPost(hidden, ids[251]), ids.slice(2))
  })

  it("trims an oversized session to the newest 250 posts", () => {
    assert.deepEqual(addHiddenPost(ids.slice(0, 251), ids[251]), ids.slice(2))
  })

  it("preserves the order and contents when hiding a duplicate at capacity", () => {
    let hidden = ids.slice(0, 250)
    assert.deepEqual(addHiddenPost(hidden, ids[0]), ids.slice(0, 250))
  })
})
