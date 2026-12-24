import { redirect } from "remix/response/redirect"
import { createController } from "remix/router"

import { api } from "../../lib/api.ts"
import { getHiddenPostIdsFromSession, hideAction } from "../../lib/session.ts"
import { routes } from "../../routes.ts"
import { Document } from "../../ui/document.tsx"
import { Feed } from "../../ui/feed.tsx"

export const homeController = createController(routes.home, {
  actions: {
    action() {
      return hideAction(routes.home.index.href())
    },

    async index(context) {
      let pageParam = context.url.searchParams.get("page")

      if (pageParam && pageParam === "1") {
        context.url.searchParams.delete("page")
        return redirect(context.url.toString())
      }

      let page = Number(pageParam) || 1

      let pages = [...Array.from({ length: page }).keys()]
      let hidden = getHiddenPostIdsFromSession()
      let result = await Promise.all(
        pages.map((current) => api.get_posts("/topstories.json", hidden, current + 1)),
      )

      let stories = result.flatMap((p) => p.stories)
      let has_more = result.at(-1)?.has_more ?? false

      return context.render(
        <Document>
          <Feed stories={stories} page={page} hasMore={has_more} />
        </Document>,
      )
    },
  },
})
