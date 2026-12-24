import { createController } from "remix/router"

import { api } from "../../lib/api.ts"
import { getHiddenPostIdsFromSession, hideAction } from "../../lib/session.ts"
import { routes } from "../../routes.ts"
import { Document } from "../../ui/document.tsx"
import { Feed } from "../../ui/feed.tsx"

export const jobsController = createController(routes.jobs, {
  actions: {
    action() {
      return hideAction(routes.jobs.index.href())
    },

    async index(context) {
      let hidden = getHiddenPostIdsFromSession()
      let result = await api.get_posts("/jobstories.json", hidden)

      return context.render(
        <Document>
          <Feed stories={result.stories} />
        </Document>,
      )
    },
  },
})
