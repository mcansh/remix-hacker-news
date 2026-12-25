import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { addHiddenPost, removeHiddenPost } from "./hidden-posts.ts"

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

  it("keeps the longest ordered suffix that fits both limits after every hide", () => {
    let hidden: number[] = []
    for (let index = 0; index < 600; index++) {
      let id = index >= 250 && index % 2 === 0 ? Number.MAX_SAFE_INTEGER - index : 51039008 + index
      let candidates = [...hidden, id]
      hidden = addHiddenPost(hidden, id)
      assert.deepEqual(hidden, candidates.slice(-hidden.length))
      assert.ok(hidden.length <= 250)
      assert.ok(JSON.stringify(hidden).length <= 2500)
      if (hidden.length < candidates.length && hidden.length < 250) {
        assert.ok(JSON.stringify(candidates.slice(-hidden.length - 1)).length > 2500)
      }
      assert.deepEqual(addHiddenPost(hidden, hidden[index % hidden.length]), hidden)
    }
  })
})

describe("removeHiddenPost", () => {
  it("removes the selected ID without reordering the others or mutating the input", () => {
    let hidden = [30, 10, 20]
    assert.deepEqual(removeHiddenPost(hidden, 10), [30, 20])
    assert.deepEqual(hidden, [30, 10, 20])
  })

  it("removes every occurrence and leaves the result unchanged on repeat", () => {
    let hidden = removeHiddenPost([10, 20, 10], 10)
    assert.deepEqual(hidden, [20])
    assert.deepEqual(removeHiddenPost(hidden, 10), [20])
  })

  it("returns an empty list after removing the last post or starting empty", () => {
    assert.deepEqual(removeHiddenPost([10], 10), [])
    assert.deepEqual(removeHiddenPost([], 10), [])
  })
})
