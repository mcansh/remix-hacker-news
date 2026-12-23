import { cloudflare } from "@cloudflare/vite-plugin"
import tailwindcss from "@tailwindcss/vite"
import { remix } from "pitlane/vite-plugin-remix"
import { defineConfig } from "vite"
import devtoolsJson from "vite-plugin-devtools-json"

export default defineConfig({
  plugins: [
    remix({ serverHandler: false }),
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    devtoolsJson(),
    tailwindcss(),
  ],
  server: { port: 44100 },
  css: { transformer: "lightningcss" },
})
