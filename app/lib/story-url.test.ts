import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { storyUrl } from "./story-url.ts"

describe("storyUrl", () => {
  it("keeps http and https story links and drops every other value", () => {
    assert.equal(storyUrl("https://example.com/post"), "https://example.com/post")
    assert.equal(storyUrl("http://example.com/post"), "http://example.com/post")
    assert.equal(storyUrl("javascript:alert(1)"), undefined)
    assert.equal(storyUrl("ftp://example.com/post"), undefined)
    assert.equal(storyUrl("not a url"), undefined)
    assert.equal(storyUrl(""), undefined)
    assert.equal(storyUrl(null), undefined)
    assert.equal(storyUrl(undefined), undefined)
  })
})
