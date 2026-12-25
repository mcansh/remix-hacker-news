import type { ScriptEntry } from "pitlane/assets"
import type { Middleware } from "remix/router"
import { createContextKey } from "remix/router"

export interface DocumentAssets {
  scriptEntry: ScriptEntry
  stylesheets: string[]
}

export const DocumentAssets = createContextKey<DocumentAssets>()

export function documentAssets(value: DocumentAssets): Middleware<{
  key: typeof DocumentAssets
  value: DocumentAssets
}> {
  return (context, next) => {
    context.set(DocumentAssets, value)
    return next()
  }
}
