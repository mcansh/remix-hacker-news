import type { Handle, RemixNode } from "remix/component"
import { ImportMap } from "remix/component/server"
import { getContext } from "remix/middleware/async-context"

import { DocumentAssets } from "../middleware/document-assets.ts"
import { Layout } from "./layout.tsx"

export interface DocumentProps {
  children?: RemixNode
  title?: string
}

const DEFAULT_TITLE = "Remix Hacker News"

export function Document(handle: Handle<DocumentProps>) {
  let context = getContext()
  let { scriptEntry, stylesheets } = context.get(DocumentAssets)
  return () => {
    let { title = DEFAULT_TITLE, children } = handle.props
    return (
      <html lang="en">
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{title}</title>
          <meta name="description" content="Hacker News made with Remix.run" />
          <meta name="robots" content="noindex, nofollow" />
          <link rel="canonical" href={context.url.href} />

          <link href="/favicon.svg" rel="icon" type="image/svg+xml" />
          {stylesheets.map((href) => (
            <link key={href} href={href} rel="stylesheet" />
          ))}

          <ImportMap value={scriptEntry.importMap} />
          {scriptEntry.preloads.map((href) => (
            <link key={href} href={href} rel="modulepreload" />
          ))}
          <script async src={scriptEntry.href} type="module" />
        </head>
        <body>
          <Layout>{children}</Layout>
        </body>
      </html>
    )
  }
}
