import type { AssetResolver } from "pitlane/assets"
import { asyncContext } from "remix/middleware/async-context"
import { formData } from "remix/middleware/form-data"
import { render } from "remix/middleware/render"
import { session } from "remix/middleware/session"
import { staticFiles } from "remix/middleware/static"
import type { Middleware, MiddlewareContext } from "remix/router"
import { createMiddleware } from "remix/router"

import { createSessionCookie, sessionStorage } from "./lib/session.ts"
import { documentAssets } from "./middleware/document-assets.ts"
import type { DocumentAssets } from "./middleware/document-assets.ts"

export interface RouterOptions {
  assets?: AssetResolver
  document: DocumentAssets
  sessionSecrets: string[]
}

const preventIndexing: Middleware = async (_, next) => {
  let response = await next()
  if (response.headers.get("Content-Type")?.startsWith("text/html")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow")
  }
  return response
}

export function createAppMiddleware({ assets, document, sessionSecrets }: RouterOptions) {
  return createMiddleware(
    staticFiles("./public"),
    staticFiles("./dist/client"),
    preventIndexing,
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
