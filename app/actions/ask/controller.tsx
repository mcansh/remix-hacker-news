import { createController } from "remix/router"

import { api } from "../../lib/api.ts"
import { getHiddenPostIdsFromSession, hideAction } from "../../lib/session.ts"
import { routes } from "../../routes.ts"
import { Document } from "../../ui/document.tsx"
import { Feed } from "../../ui/feed.tsx"

export const askController = createController(routes.ask, {
  actions: {
    action() {
      return hideAction(routes.ask.index.href())
    },

    async index(context) {
      let hidden = getHiddenPostIdsFromSession()
      let result = await api.get_posts("/askstories.json", hidden, 1)
      return context.render(
        <Document title="Ask | Remix Hacker News">
          <Feed stories={result.stories} />
        </Document>,
      )
    },
  },
})
