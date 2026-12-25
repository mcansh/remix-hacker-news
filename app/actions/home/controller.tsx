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

      let page = Number(pageParam ?? 1)
      if (pageParam != null && (!Number.isSafeInteger(page) || page <= 1)) {
        context.url.searchParams.delete("page")
        return redirect(context.url.toString())
      }

      let hidden = getHiddenPostIdsFromSession()
      let { stories, has_more } = await api.get_posts("/topstories.json", hidden, page, {
        cumulative: true,
      })

      return context.render(
        <Document>
          <Feed stories={stories} page={page} hasMore={has_more} heading="Top stories" />
        </Document>,
      )
    },
  },
})
