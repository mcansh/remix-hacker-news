import * as assert from "remix/assert"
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
      return links
        .find(
          (link) =>
            link.textContent === label || link.textContent === `${label} (opens in new tab)`,
        )
        ?.getAttribute("href")
    }
    assert.equal(href("External story"), "https://example.org/story")
    assert.expect(container.textContent).toMatch(/External story \(opens in new tab\)/)
    assert.expect(container.textContent).toMatch(/\(example\.org\)/)
    assert.equal(href("Ask HN"), "/item/53")
    assert.equal(href("ada"), "/user/ada")
    assert.expect(container.textContent).toMatch(/1 point by ada/)
    assert.expect(container.textContent).toMatch(/2 points by ada/)
    assert.equal(href("1 comment"), "/item/42")
    assert.equal(href("discuss"), "/item/53")
    assert.equal(container.querySelectorAll("ol > li").length, 2)
  })

  it("omits discussion links when the comment count is absent", (t) => {
    let { container, cleanup } = render(<Feed stories={[{ ...story, type: "job" }]} />)
    t.after(cleanup)
    assert.expect(container.textContent).toMatch(/External story/)
    assert.expect(container.textContent).not.toMatch(/discuss|comment/)
  })

  async function submitStory(feed: ReturnType<typeof render>, index: number) {
    let form = feed.container.querySelectorAll("form")[index]
    let button = form.querySelector("button")
    assert.ok(button)
    let submissions: FormData[] = []
    form.addEventListener("submit", (event) => {
      event.preventDefault()
      submissions.push(new FormData(form, event.submitter))
    })
    await feed.act(() => button.click())
    assert.equal(form.method, "post")
    assert.equal(submissions.length, 1)
    return Object.fromEntries(submissions[0])
  }

  it("submits the selected story ID and hide intent", async (t) => {
    let feed = render(<Feed stories={stories} />)
    t.after(feed.cleanup)
    assert.deepEqual(await submitStory(feed, 1), { id: "53", intent: "hide" })
  })

  it("labels and submits unhide for a hidden feed", async (t) => {
    let feed = render(<Feed stories={stories} hidden />)
    t.after(feed.cleanup)
    assert.equal(feed.$("button")?.textContent, "unhide")
    assert.equal(feed.$("button")?.getAttribute("aria-label"), "Unhide External story")
    assert.deepEqual(await submitStory(feed, 0), { id: "42", intent: "unhide" })
  })

  it("links to the next page only when more stories are available", (t) => {
    let feed = render(<Feed stories={stories} page={2} hasMore />)
    t.after(feed.cleanup)
    assert.equal(feed.$('a[href="?page=3"]')?.textContent, "More")
    assert.equal(feed.$('a[href="?page=3"]')?.getAttribute("aria-label"), "More stories")
    assert.equal(feed.$('a[href="?page=3"]')?.getAttribute("data-rmx-reset-scroll"), "manual")
    let last = render(<Feed stories={stories} page={3} hasMore={false} />)
    t.after(last.cleanup)
    assert.expect(last.container.textContent).not.toMatch(/More/)
  })
})
