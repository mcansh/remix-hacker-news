import * as assert from "remix/assert"
import * as s from "remix/data-schema"
import { describe, it } from "remix/test"

import { itemId, itemIdText } from "./item-id.ts"

describe("Hacker News item IDs", () => {
  it("accepts only positive safe integers and their decimal representation", () => {
    for (let id of [1, 51039008, Number.MAX_SAFE_INTEGER]) {
      assert.equal(s.parse(itemId, id), id)
      assert.equal(s.parse(itemIdText, String(id)), id)
    }
    for (let id of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      assert.equal(s.parseSafe(itemId, id).success, false)
      assert.equal(s.parseSafe(itemIdText, String(id)).success, false)
    }
    for (let text of ["", " 1", "+1", "01", "1e3", "0x10", "1.0", "3abc"]) {
      assert.equal(s.parseSafe(itemIdText, text).success, false)
    }
  })
})
