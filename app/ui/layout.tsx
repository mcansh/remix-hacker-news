import type { Handle, RemixNode } from "remix/component"

import { Header } from "./header.tsx"

export function Layout(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <div className="text-base text-default">
      <div className="mx-auto w-full bg-bg sm:mt-2.5 md:w-[85%] md:min-w-[min(100%,49.75rem)]">
        <Header />
        {handle.props.children}
      </div>
    </div>
  )
}
