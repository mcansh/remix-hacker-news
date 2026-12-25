import type { Handle, RemixNode } from "remix/component"

import { Header } from "./header.tsx"

export function Layout(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <div className="text-base text-default">
      <div className="mx-auto w-full bg-bg sm:mt-2.5 md:w-[85%] md:min-w-[min(100%,49.75rem)]">
        <a
          href="#main-content"
          className="sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:left-2 focus-visible:top-2 focus-visible:z-10 focus-visible:bg-bg focus-visible:px-2 focus-visible:py-1 focus-visible:text-black"
        >
          Skip to content
        </a>
        <Header />
        <main id="main-content" tabIndex={-1}>
          {handle.props.children}
        </main>
      </div>
    </div>
  )
}
