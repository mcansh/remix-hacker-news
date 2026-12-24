import { defineConfig } from "playwright/test"

export default defineConfig({
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  use: {
    actionTimeout: 5000,
    navigationTimeout: 5000,
    locale: "en-US",
    timezoneId: "America/Detroit",
    viewport: { width: 1280, height: 720 },
  },
})
