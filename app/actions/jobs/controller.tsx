import { createController } from "remix/router"

import { api } from "../../lib/api.ts"
import { hideAction } from "../../lib/session.ts"
import { routes } from "../../routes.ts"
import { Document } from "../../ui/document.tsx"
import { Feed } from "../../ui/feed.tsx"

export const jobsController = createController(routes.jobs, {
  actions: {
    action() {
      return hideAction(routes.jobs.index.href())
    },

    async index(context) {
      let result = await api.get_posts("/jobstories.json")

      return context.render(
        <Document>
          <Feed stories={result.stories} />
        </Document>,
      )
    },
  },
})
