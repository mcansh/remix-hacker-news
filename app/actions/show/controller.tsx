import { createController } from "remix/router"

import { api } from "../../lib/api.ts"
import { hideAction } from "../../lib/session.ts"
import { routes } from "../../routes.ts"
import { Document } from "../../ui/document.tsx"
import { Feed } from "../../ui/feed.tsx"

export const showController = createController(routes.show, {
  actions: {
    action() {
      return hideAction(routes.show.index.href())
    },

    async index(context) {
      let result = await api.get_posts("/showstories.json")
      return context.render(
        <Document title="Show | Remix Hacker News">
          <Feed stories={result.stories} />
        </Document>,
      )
    },
  },
})
