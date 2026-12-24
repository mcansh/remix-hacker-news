import { createController } from "remix/router"

import { api } from "../../lib/api.ts"
import { hideAction } from "../../lib/session.ts"
import { routes } from "../../routes.ts"
import { Document } from "../../ui/document.tsx"
import { Feed } from "../../ui/feed.tsx"

export const frontController = createController(routes.front, {
  actions: {
    action() {
      return hideAction(routes.ask.index.href())
    },

    async index(context) {
      try {
        let result = await api.get_posts("/frontstories.json", [], 1)
        return context.render(
          <Document>
            <Feed stories={result.stories} />
          </Document>,
        )
      } catch (error) {
        return context.render(
          <Document>
            <p>failed to load front stories</p>
          </Document>,
          { status: 503 },
        )
      }
    },
  },
})
