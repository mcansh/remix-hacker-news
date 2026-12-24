import { readFileSync, readdirSync } from "node:fs"
import { resolve } from "node:path"

import { Miniflare, Response } from "miniflare"

import { hackerNews } from "./fixtures/hacker-news.ts"

export const secrets = [
  "current-session-secret-for-tests-only",
  "previous-session-secret-for-tests-only",
]

export function createWorker() {
  let output = resolve(".cloudflare/output/v0/workers/default")
  let bundle = resolve(output, "bundle")
  let config = JSON.parse(readFileSync(resolve(output, "worker.config.json"), "utf8"))
  if (config.env.SESSION_SECRETS?.type !== "secret")
    throw new Error("Expected a SESSION_SECRETS secret binding")
  let modules = Object.fromEntries(
    readdirSync(bundle)
      .filter((name) => name.endsWith(".js"))
      .map((name) => [
        name,
        { type: "esm" as const, contents: readFileSync(resolve(bundle, name), "utf8") },
      ]),
  )
  return new Miniflare({
    cf: false,
    workers: [
      {
        config: {
          name: config.name,
          compatibilityDate: config.compatibilityDate,
          compatibilityFlags: config.compatibilityFlags,
          manifest: { mainModule: config.manifest.mainModule, modules },
          env: { SESSION_SECRETS: { type: "text", value: secrets.join(",") } },
          assets: { directory: resolve(output, "assets"), hasUserWorker: true },
        },
        dev: {
          outboundService: {
            type: "fetcher",
            handler: (request) => Response.json(hackerNews(new URL(request.url))),
          },
        },
      },
    ],
  })
}
