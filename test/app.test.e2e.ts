import assert from "node:assert/strict"
import { after, before, describe, it } from "node:test"

import { chromium } from "playwright"
import type { Browser } from "playwright"

import { createWorker } from "./worker.ts"

describe("Hacker News in Chromium", () => {
  let worker = createWorker()
  let browser: Browser
  before(async () => {
    await worker.ready
    browser = await chromium.launch()
  })
  after(async () => {
    await browser?.close()
    await worker.dispose()
  })

  async function openFeed() {
    let page = await browser.newPage({ baseURL: (await worker.ready).href })
    page.setDefaultTimeout(5000)
    await page.goto("/")
    await page.getByRole("link", { name: "Story 1", exact: true }).waitFor()
    return page
  }

  it("keeps a hidden story out of the feed across reloads", async () => {
    let page = await openFeed()
    let first = page.getByRole("link", { name: "Story 1", exact: true })
    await page.getByRole("button", { name: "hide" }).first().click()
    await page.getByText("Story 31", { exact: true }).waitFor()
    assert.equal(await first.count(), 0)
    await page.reload()
    await page.getByText("Story 2", { exact: true }).waitFor()
    assert.equal(await first.count(), 0)
    await page.close()
  })

  it("appends the last page without duplicating earlier stories", async () => {
    let page = await openFeed()
    let more = page.getByRole("link", { name: "More", exact: true })
    await more.click()
    await page.getByText("Story 31", { exact: true }).waitFor()
    let titles = await page.getByRole("link", { name: /^Story \d+$/ }).allTextContents()
    assert.deepEqual(
      titles,
      Array.from({ length: 31 }, (_, i) => `Story ${i + 1}`),
    )
    assert.equal(await more.count(), 0)
    await page.close()
  })

  it("renders a story and its streamed replies", async () => {
    let page = await openFeed()
    await page.getByRole("link", { name: "2 comments" }).click()
    await page.getByRole("heading", { name: "Story 1", exact: true }).waitFor()
    await page.getByText("First comment", { exact: true }).waitFor()
    await page.getByText("Nested reply", { exact: true }).waitFor()
    assert.equal(await page.getByText("Loading Comments...").count(), 0)
    await page.close()
  })

  it("navigates from a feed to a profile and restores both via browser history", async () => {
    let page = await openFeed()
    await page.getByRole("link", { name: "ask", exact: true }).click()
    await page.waitForURL("**/ask")
    await page.getByRole("link", { name: "ada", exact: true }).first().click()
    await page.getByText("karma: 42").waitFor()
    await page.goBack()
    await page.getByText("Story 1", { exact: true }).waitFor()
    assert.equal(new URL(page.url()).pathname, "/ask")
    await page.goForward()
    await page.getByText("user: ada").waitFor()
    await page.close()
  })
})
