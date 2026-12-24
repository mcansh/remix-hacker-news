import assert from "remix/assert"
import { describe, it } from "remix/test"

import { assertRedirect, request } from "../../../test/router.ts"

describe("Home controller", () => {
  async function feed(path: string) {
    let response = await request(path)
    assert.equal(response.status, 200)
    return response.text()
  }

  it("More appends the remaining stories and disappears on the last page", async () => {
    let first = await feed("/")
    assert.match(first, /href="\?page=2"[^>]*>More</)
    assert.doesNotMatch(first, /\bStory 31\b/)
    let second = await feed("/?page=2")
    assert.match(second, /\bStory 1\b/)
    assert.match(second, /\bStory 31\b/)
    assert.doesNotMatch(second, />More</)
  })

  it("stories without comments link to the discussion", async () => {
    assert.match(await feed("/"), /href="\/item\/51039009"[^>]*>discuss</)
  })

  it("invalid and first page parameters redirect without losing other parameters", async () => {
    for (let page of ["1", "0", "-1", "1.5", "abc", "Infinity", "999999999999999999"]) {
      assertRedirect(await request(`/?page=${page}&keep=yes`), "/?keep=yes")
    }
  })
})
