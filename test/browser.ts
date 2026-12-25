import type { TestContext } from "remix/test"

import { createWorker } from "./worker.ts"

export async function openFeed(t: TestContext, path = "/") {
  let worker = createWorker()
  let page = await t.serve({
    baseUrl: (await worker.ready).href,
    close: () => worker.dispose(),
  })
  await page.goto(path)
  await page.getByRole("link", { name: "Story 1", exact: true }).waitFor()
  return page
}
