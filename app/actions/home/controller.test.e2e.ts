import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { openFeed } from "../../../test/browser.ts"

describe("Home feed", () => {
  it("loads the site icon and feed styles from the built Worker", async (t) => {
    let page = await openFeed(t)
    let logo = page.getByRole("img", { name: "remix logo" })
    await logo.evaluate((image: HTMLImageElement) => image.decode())
    assert.equal(
      await logo.getAttribute("src"),
      await page.locator('link[rel="icon"]').getAttribute("href"),
    )
    assert.equal(
      await page.evaluate(() =>
        Array.from(document.styleSheets).some((sheet) => sheet.href && sheet.cssRules.length > 0),
      ),
      true,
    )
  })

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
})
