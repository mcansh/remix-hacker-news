import assert from "remix/assert"
import { describe, it } from "remix/test"

import { assertRedirect, request } from "../../test/router.ts"

describe("Root controller", () => {
  it("the news alias redirects to the story or home", async () => {
    assertRedirect(await request("/news?id=51039008"), "/item/51039008")
    assertRedirect(await request("/news"), "/")
  })

  it("missing stories, discussions and users return 404", async () => {
    for (let path of ["/item/999", "/item/51039008abc", "/item/999/comments", "/user/missing"]) {
      assert.equal((await request(path)).status, 404, path)
    }
  })

  it("returns a comments fragment without the page shell", async () => {
    let response = await request("/item/51039008/comments")
    assert.equal(response.status, 200)
    let fragment = await response.text()
    assert.match(fragment, /First comment[\s\S]*Nested reply/)
    assert.doesNotMatch(fragment, /<html|<header|Loading Comments/)
  })

  it("renders the user profile with karma and the site icon", async () => {
    let response = await request("/user/ada")
    assert.equal(response.status, 200)
    let html = await response.text()
    assert.match(html, /user: ada/)
    assert.match(html, /karma: 42/)
    assert.match(html, /<link [^>]*href="\/favicon.svg"[^>]*rel="icon"/)
  })
})
