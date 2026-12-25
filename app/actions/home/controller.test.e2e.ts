import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { openFeed } from "../../../test/browser.ts"

function parseRgb(color: string) {
  let match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (!match) throw new Error(color)
  return [Number(match[1]), Number(match[2]), Number(match[3])] as const
}

function luminance([r, g, b]: readonly [number, number, number]) {
  let channels = [r, g, b].map((value) => {
    let channel = value / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

function contrastRatio(foreground: string, background: string) {
  let fg = luminance(parseRgb(foreground))
  let bg = luminance(parseRgb(background))
  return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
}

async function paintedStyle(locator: {
  evaluate: (
    fn: (element: Element) => { color: string; background: string; fontSize: number },
  ) => Promise<{ color: string; background: string; fontSize: number }>
}) {
  return locator.evaluate((element) => {
    function background(node: Element | null): string {
      while (node) {
        let color = getComputedStyle(node).backgroundColor
        if (color !== "rgba(0, 0, 0, 0)" && color !== "transparent") return color
        node = node.parentElement
      }
      return "rgb(255, 255, 255)"
    }
    let style = getComputedStyle(element)
    return {
      color: style.color,
      background: background(element),
      fontSize: Number.parseFloat(style.fontSize),
    }
  })
}

describe("Home feed", () => {
  it("keeps navigation in view on small phones and tablets", async (t) => {
    let page = await openFeed(t)
    for (let width of [320, 360, 375, 768, 795, 796]) {
      await page.setViewportSize({ width, height: 800 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      let nav = page.getByRole("navigation")
      assert.equal(
        await nav.evaluate((element) => element.scrollWidth <= element.clientWidth),
        true,
      )
    }
  })

  it("keeps story metadata readable on the feed background", async (t) => {
    let page = await openFeed(t)
    let style = await paintedStyle(page.getByText("10 points by", { exact: false }).first())
    assert.ok(style.fontSize >= 10.5)
    assert.ok(contrastRatio(style.color, style.background) >= 4.5)
  })

  it("keeps default gray text readable on the feed background", async (t) => {
    let page = await openFeed(t)
    let style = await paintedStyle(page.getByText("1.", { exact: true }).first())
    assert.ok(contrastRatio(style.color, style.background) >= 4.5)
  })

  it("marks the current nav link with black underlined text", async (t) => {
    let page = await openFeed(t, "/newest")
    let current = page.getByRole("link", { name: "new", exact: true })
    assert.equal(await current.getAttribute("aria-current"), "page")
    let style = await current.evaluate((element) => {
      let computed = getComputedStyle(element)
      return {
        color: computed.color,
        background: getComputedStyle(element.closest("header") ?? element).backgroundColor,
        textDecoration: computed.textDecorationLine,
      }
    })
    assert.ok(contrastRatio(style.color, style.background) >= 4.5)
    assert.match(style.textDecoration, /underline/)
  })

  it("moves keyboard focus from the skip link to main content", async (t) => {
    let page = await openFeed(t)
    await page.keyboard.press("Tab")
    let skip = page.getByRole("link", { name: "Skip to content", exact: true })
    assert.equal(await skip.evaluate((element) => element === document.activeElement), true)
    await page.keyboard.press("Enter")
    assert.equal(await page.evaluate(() => document.activeElement?.id), "main-content")
    assert.equal(await page.getByRole("main").count(), 1)
  })

  it("underlines feed metadata controls on hover and keyboard focus", async (t) => {
    let page = await openFeed(t)
    for (let control of [
      page.getByRole("link", { name: "ada", exact: true }).first(),
      page.getByRole("button", { name: "Hide Story 1", exact: true }),
      page.getByRole("link", { name: "2 comments on Story 1", exact: true }),
    ]) {
      assert.equal(
        await control.evaluate((element) => getComputedStyle(element).textDecorationLine),
        "none",
      )
      await control.hover()
      assert.match(
        await control.evaluate((element) => getComputedStyle(element).textDecorationLine),
        /underline/,
      )
      await control.focus()
      assert.match(
        await control.evaluate((element) => getComputedStyle(element).textDecorationLine),
        /underline/,
      )
    }
  })

  it("exposes the story feed as an ordered list", async (t) => {
    let page = await openFeed(t)
    assert.equal((await page.getByRole("list").count()) > 0, true)
    assert.equal(await page.locator("ol > li").count(), 30)
  })

  it("exposes a single page heading", async (t) => {
    let page = await openFeed(t)
    assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1)
    assert.equal(await page.getByRole("heading", { name: "Top stories", exact: true }).count(), 1)
  })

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
    await page.getByRole("button", { name: "Hide Story 1", exact: true }).click()
    await page.getByText("Story 31", { exact: true }).waitFor()
    assert.equal(await first.count(), 0)
    await page.reload()
    await page.getByText("Story 2", { exact: true }).waitFor()
    assert.equal(await first.count(), 0)
  })

  it("appends the last page without duplicating earlier stories", async (t) => {
    let page = await openFeed(t)
    let more = page.getByRole("link", { name: "More stories", exact: true })
    await more.click()
    await page.getByText("Story 31", { exact: true }).waitFor()
    let titles = await page.getByRole("link", { name: /^Story \d+/ }).allTextContents()
    assert.deepEqual(
      titles.map((title) => title.replace(" (opens in new tab)", "")),
      Array.from({ length: 31 }, (_, i) => `Story ${i + 1}`),
    )
    assert.equal(await more.count(), 0)
  })

  it("keeps the feed scroll position when opening the next page", async (t) => {
    let page = await openFeed(t)
    let more = page.getByRole("link", { name: "More stories", exact: true })
    await more.scrollIntoViewIfNeeded()
    assert.ok((await page.evaluate(() => window.scrollY)) > 0)
    await page.evaluate(() => window.scrollTo(0, 400))
    let mid = await page.evaluate(() => window.scrollY)
    assert.equal(mid, 400)
    await more.evaluate((element: HTMLAnchorElement) => element.click())
    await page.getByText("Story 31", { exact: true }).waitFor()
    assert.equal(new URL(page.url()).searchParams.get("page"), "2")
    let after = await page.evaluate(() => window.scrollY)
    assert.equal(after, mid)

    await page.goBack()
    await page.getByRole("link", { name: "More stories", exact: true }).waitFor()
    assert.equal(new URL(page.url()).searchParams.get("page"), null)
    assert.equal(await page.getByText("Story 31", { exact: true }).count(), 0)
    let back = await page.evaluate(() => window.scrollY)
    assert.equal(back, mid)

    await page.goForward()
    await page.getByText("Story 31", { exact: true }).waitFor()
    assert.equal(new URL(page.url()).searchParams.get("page"), "2")
    let forward = await page.evaluate(() => window.scrollY)
    assert.equal(forward, after)
  })

  it("still starts story and nav pages at the top", async (t) => {
    let page = await openFeed(t)
    let more = page.getByRole("link", { name: "More stories", exact: true })
    await more.scrollIntoViewIfNeeded()
    assert.ok((await page.evaluate(() => window.scrollY)) > 0)
    await page.getByRole("link", { name: "2 comments on Story 1", exact: true }).click()
    await page.getByRole("heading", { name: "Story 1", exact: true }).waitFor()
    assert.equal(await page.evaluate(() => window.scrollY), 0)

    await page.goto("/")
    await page.getByRole("link", { name: "Story 1", exact: true }).waitFor()
    await page.getByRole("link", { name: "More stories", exact: true }).scrollIntoViewIfNeeded()
    assert.ok((await page.evaluate(() => window.scrollY)) > 0)
    await page.getByRole("link", { name: "new", exact: true }).click()
    await page.waitForURL("**/newest")
    await page.getByRole("link", { name: "Story 1", exact: true }).waitFor()
    assert.equal(await page.evaluate(() => window.scrollY), 0)
  })
})
