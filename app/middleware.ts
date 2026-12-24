import type { AssetResolver } from "pitlane/assets"
import { asyncContext } from "remix/middleware/async-context"
import { formData } from "remix/middleware/form-data"
import { render } from "remix/middleware/render"
import { session } from "remix/middleware/session"
import { staticFiles } from "remix/middleware/static"
import type { MiddlewareContext } from "remix/router"
import { createMiddleware } from "remix/router"

import { createSessionCookie, sessionStorage } from "./lib/session.ts"
import { documentAssets } from "./middleware/document-assets.ts"
import type { DocumentAssets } from "./middleware/document-assets.ts"

export interface RouterOptions {
  assets?: AssetResolver
  document: DocumentAssets
  sessionSecrets: string[]
}

export function createAppMiddleware({ assets, document, sessionSecrets }: RouterOptions) {
  return createMiddleware(
    staticFiles("./public"),
    staticFiles("./dist/client"),
    formData(),
    asyncContext(),
    documentAssets(document),
    render({ assets }),
    session(createSessionCookie(sessionSecrets), sessionStorage),
  )
}

type AppContext = MiddlewareContext<ReturnType<typeof createAppMiddleware>>

declare module "remix/router" {
  interface RouterTypes {
    context: AppContext
  }
}
