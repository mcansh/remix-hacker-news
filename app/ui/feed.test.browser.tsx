import assert from "remix/assert"
import { render } from "remix/component/test"
import { describe, it } from "remix/test"

import type { Feed as Stories } from "../lib/api.ts"
import { Feed } from "./feed.tsx"

const story = {
  id: 42,
  number: 1,
  title: "External story",
  type: "story",
  by: "ada",
  time: 1700000000,
  relative_date: "an hour ago",
  score: 1,
  descendants: undefined,
  url: undefined,
} satisfies Stories[number]

const stories = [
  { ...story, url: "https://example.org/story", descendants: 1 },
  { ...story, id: 53, number: 2, title: "Ask HN", score: 2, descendants: 0 },
] satisfies Stories

describe("Feed", () => {
  it("links external stories to their source and text posts to their discussion", (t) => {
    let { container, cleanup } = render(<Feed stories={stories} />)
    t.after(cleanup)
    let links = Array.from(container.querySelectorAll("a"))
    function href(label: string) {
      return links.find((link) => link.textContent === label)?.getAttribute("href")
    }
    assert.equal(href("External story"), "https://example.org/story")
    assert.match(container.textContent, /\(example\.org\)/)
    assert.equal(href("Ask HN"), "/item/53")
    assert.equal(href("ada"), "/user/ada")
    assert.match(container.textContent, /1 point by ada/)
    assert.match(container.textContent, /2 points by ada/)
    assert.equal(href("1 comment"), "/item/42")
    assert.equal(href("discuss"), "/item/53")
  })

  it("omits discussion links when the comment count is absent", (t) => {
    let { container, cleanup } = render(<Feed stories={[{ ...story, type: "job" }]} />)
    t.after(cleanup)
    assert.match(container.textContent, /External story/)
    assert.doesNotMatch(container.textContent, /discuss|comment/)
  })

  it("posts the selected story ID and hide intent", (t) => {
    let { container, cleanup } = render(<Feed stories={stories} />)
    t.after(cleanup)
    let form = container.querySelectorAll("form")[1]
    let button = form.querySelector("button")
    assert.ok(button)
    assert.equal(form.method, "post")
    assert.equal(button.type, "submit")
    assert.deepEqual(Object.fromEntries(new FormData(form, button)), { id: "53", intent: "hide" })
  })

  it("links to the next page only when more stories are available", (t) => {
    let feed = render(<Feed stories={stories} page={2} hasMore />)
    t.after(feed.cleanup)
    assert.equal(feed.$('a[href="?page=3"]')?.textContent, "More")
    let last = render(<Feed stories={stories} page={3} hasMore={false} />)
    t.after(last.cleanup)
    assert.doesNotMatch(last.container.textContent, /More/)
  })
})
