import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { openFeed } from "../../test/browser.ts"

describe("Story and profile navigation", () => {
  it("renders a story and its streamed replies", async (t) => {
    let page = await openFeed(t)
    await page.getByRole("link", { name: "2 comments on Story 1", exact: true }).click()
    await page.getByRole("heading", { name: "Story 1", exact: true }).waitFor()
    await page.getByText("First comment", { exact: true }).waitFor()
    await page.getByText("Nested reply", { exact: true }).waitFor()
    assert.equal(await page.getByText("Loading Comments...").count(), 0)
  })

  it("keeps long story HTML inside a 320px viewport", async (t) => {
    let page = await openFeed(t)
    await page.goto("/item/800")
    await page.getByRole("heading", { name: "Busy thread", exact: true }).waitFor()
    await page.setViewportSize({ width: 320, height: 800 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    let pre = page.locator("pre")
    assert.equal(await pre.evaluate((element) => getComputedStyle(element).overflowX), "auto")
    assert.equal(
      await pre.evaluate((element) => element.getBoundingClientRect().width <= 320),
      true,
    )
  })

  it("underlines links inside story HTML", async (t) => {
    let page = await openFeed(t)
    await page.goto("/item/800")
    let link = page.getByRole("link", { name: "example link", exact: true })
    await link.waitFor()
    assert.match(
      await link.evaluate((element) => getComputedStyle(element).textDecorationLine),
      /underline/,
    )
  })

  it("loads the remaining discussion in order as the reader scrolls", async (t) => {
    let page = await openFeed(t)
    await page.goto("/item/800")
    await page.getByText("Reply 10", { exact: true }).waitFor()
    assert.equal(await page.getByText("Reply 11", { exact: true }).count(), 0)
    await page.getByText("Reply 10", { exact: true }).scrollIntoViewIfNeeded()
    await page.getByText("Reply 20", { exact: true }).scrollIntoViewIfNeeded()
    await page.getByText("Reply 21", { exact: true }).waitFor()
    assert.deepEqual(
      await page.getByText(/^Reply \d+$/).allTextContents(),
      Array.from({ length: 21 }, (_, i) => `Reply ${i + 1}`),
    )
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
