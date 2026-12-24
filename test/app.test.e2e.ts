import assert from "remix/assert"
import { describe, it } from "remix/test"
import type { TestContext } from "remix/test"

import { createWorker } from "./worker.ts"

describe("Hacker News in Chromium", () => {
  async function openFeed(t: TestContext) {
    let worker = createWorker()
    let page = await t.serve({
      baseUrl: (await worker.ready).href,
      close: () => worker.dispose(),
    })
    page.setDefaultTimeout(5000)
    await page.goto("/")
    await page.getByRole("link", { name: "Story 1", exact: true }).waitFor()
    return page
  }

  it("keeps a hidden story out of the feed across reloads", async (t) => {
    let page = await openFeed(t)
    let first = page.getByRole("link", { name: "Story 1", exact: true })
    await page.getByRole("button", { name: "hide" }).first().click()
    await page.getByText("Story 31", { exact: true }).waitFor()
    assert.equal(await first.count(), 0)
    await page.reload()
    await page.getByText("Story 2", { exact: true }).waitFor()
    assert.equal(await first.count(), 0)
  })

  it("appends the last page without duplicating earlier stories", async (t) => {
    let page = await openFeed(t)
    let more = page.getByRole("link", { name: "More", exact: true })
    await more.click()
    await page.getByText("Story 31", { exact: true }).waitFor()
    let titles = await page.getByRole("link", { name: /^Story \d+$/ }).allTextContents()
    assert.deepEqual(
      titles,
      Array.from({ length: 31 }, (_, i) => `Story ${i + 1}`),
    )
    assert.equal(await more.count(), 0)
  })

  it("renders a story and its streamed replies", async (t) => {
    let page = await openFeed(t)
    await page.getByRole("link", { name: "2 comments" }).click()
    await page.getByRole("heading", { name: "Story 1", exact: true }).waitFor()
    await page.getByText("First comment", { exact: true }).waitFor()
    await page.getByText("Nested reply", { exact: true }).waitFor()
    assert.equal(await page.getByText("Loading Comments...").count(), 0)
  })

  it("navigates from a feed to a profile and restores both via browser history", async (t) => {
    let page = await openFeed(t)
    await page.getByRole("link", { name: "ask", exact: true }).click()
    await page.waitForURL("**/ask")
    await page.getByRole("link", { name: "ada", exact: true }).first().click()
    await page.getByText("karma: 42").waitFor()
    await page.goBack()
    await page.getByText("Story 1", { exact: true }).waitFor()
    assert.equal(new URL(page.url()).pathname, "/ask")
    await page.goForward()
    await page.getByText("user: ada").waitFor()
  })
})
