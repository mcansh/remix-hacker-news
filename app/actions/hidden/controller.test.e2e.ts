import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { openFeed } from "../../../test/browser.ts"
import { seedSession } from "../../../test/session.ts"

describe("Hidden stories", () => {
  it("hides a story, restores it and removes the empty header link", async (t) => {
    let page = await openFeed(t)
    let hidden = page.getByRole("link", { name: /hidden/ })
    assert.equal(await hidden.count(), 0)
    await page.getByRole("button", { name: "Hide Story 1", exact: true }).click()
    await hidden.click()
    await page.waitForURL("**/hidden")
    await page.getByRole("button", { name: "Unhide Story 1", exact: true }).waitFor()
    assert.equal(await page.title(), "Hidden | Remix Hacker News")
    assert.equal(await hidden.innerText(), "hidden (1)")
    assert.equal(await hidden.getAttribute("aria-current"), "page")
    await page.getByText("Story 1", { exact: true }).waitFor()
    await page.getByRole("button", { name: "Unhide Story 1", exact: true }).click()
    await page.getByText("No hidden stories.").waitFor()
    assert.equal(new URL(page.url()).pathname, "/hidden")
    assert.equal(await hidden.count(), 0)
    assert.equal(await page.getByRole("button", { name: "clear all" }).count(), 0)
    await page.getByRole("link", { name: /Hacker News/ }).click()
    await page.getByText("Story 1", { exact: true }).waitFor()
  })

  it("can cancel or confirm clearing the entire hidden list", async (t) => {
    let page = await openFeed(t)
    let hide = page.getByRole("button", { name: "Hide Story 1", exact: true })
    await hide.click()
    await page.getByRole("link", { name: "hidden (1)" }).waitFor()
    await page.getByRole("button", { name: "Hide Story 2", exact: true }).click()
    await page.getByRole("link", { name: "hidden (2)" }).click()
    let clear = page.getByRole("button", { name: "clear all", exact: true })
    let dialog = page.getByRole("dialog", { name: "Unhide all stories?" })
    await clear.click()
    await dialog.getByRole("button", { name: "cancel" }).click()
    await dialog.waitFor({ state: "hidden" })
    assert.equal(await page.getByRole("button", { name: /^Unhide Story / }).count(), 2)
    await clear.click()
    await dialog.getByRole("button", { name: "clear all" }).click()
    await page.getByText("No hidden stories.").waitFor()
    await page.reload()
    assert.equal(await page.getByRole("link", { name: /hidden/ }).count(), 0)
  })

  it("fits a three-digit hidden count on phones and tablets", async (t) => {
    let page = await openFeed(t)
    let cookie = await seedSession(Array.from({ length: 250 }, (_, i) => 61000000 + i))
    await page
      .context()
      .addCookies([
        { name: "__session", value: cookie.slice(cookie.indexOf("=") + 1), url: page.url() },
      ])
    await page.reload()
    let hidden = page.getByRole("link", { name: "hidden (250)" })
    await hidden.waitFor()
    for (let width of [320, 360, 375, 390, 414, 768]) {
      await page.setViewportSize({ width, height: 800 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      assert.ok(
        await hidden.evaluate((link) => link.getBoundingClientRect().right <= window.innerWidth),
      )
    }
  })
})
