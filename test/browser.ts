import type { TestContext } from "remix/test"

import { createWorker } from "./worker.ts"

export async function openFeed(t: TestContext) {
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
