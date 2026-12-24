import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { openFeed } from "../../../test/browser.ts"

describe("Past feed", () => {
  it("keeps the URL and UTC date in sync across day, month and year jumps", async (t) => {
    let page = await openFeed(t, "/front?day=2024-03-01")
    let navigation = page.getByText(/Go back a/)

    async function checkDate(day: string, label: string) {
      await page.getByText(`Stories from ${label} (UTC)`, { exact: true }).waitFor()
      assert.equal(new URL(page.url()).searchParams.get("day"), day)
    }

    await navigation.getByRole("link", { name: "day", exact: true }).first().click()
    await checkDate("2024-02-29", "February 29, 2024")

    await navigation.getByRole("link", { name: "year", exact: true }).last().click()
    await checkDate("2025-02-28", "February 28, 2025")

    await navigation.getByRole("link", { name: "month", exact: true }).last().click()
    await checkDate("2025-03-28", "March 28, 2025")
  })
})
