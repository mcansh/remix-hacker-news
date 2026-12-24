import { bindings, defineConfig } from "cf/config"

export default defineConfig({
  worker: {
    name: "remix-hacker-news",
    entrypoint: "app/entry.server.ts",
    compatibilityDate: "2026-10-19",
    compatibilityFlags: ["nodejs_compat"],
    env: {
      SESSION_SECRETS: bindings.secret(),
    },
  },
})
