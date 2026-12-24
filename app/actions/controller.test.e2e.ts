import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { openFeed } from "../../test/browser.ts"

describe("Story and profile navigation", () => {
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
