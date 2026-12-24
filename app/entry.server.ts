import { env } from "cloudflare:workers"

import { assets, documentAssets } from "./assets.ts"
import { parseEnv } from "./lib/env.ts"
import { createAppRouter } from "./router.ts"

export default createAppRouter({
  assets,
  document: documentAssets,
  sessionSecrets: parseEnv(env).SESSION_SECRETS,
})

if (import.meta.hot) {
  import.meta.hot.accept()
}
