import { addDays } from "date-fns/addDays"
import { format } from "date-fns/format"
import { parseISO } from "date-fns/parseISO"
import { createController } from "remix/router"

import { getPastStories } from "../../lib/algolia.ts"
import { getHiddenPostIdsFromSession, hideAction } from "../../lib/session.ts"
import { routes } from "../../routes.ts"
import { Document } from "../../ui/document.tsx"
import { Feed } from "../../ui/feed.tsx"

export const frontController = createController(routes.front, {
  actions: {
    action(context) {
      return hideAction(routes.front.index.href() + context.url.search)
    },

    async index(context) {
      let today = parseISO(new Date().toISOString().slice(0, 10))
      let day = context.url.searchParams.get("day") ?? format(addDays(today, -1), "yyyy-MM-dd")
      let date = parseISO(day)
      if (!Number.isFinite(date.getTime()) || format(date, "yyyy-MM-dd") !== day) {
        return new Response("Expected a date in YYYY-MM-DD format", { status: 400 })
      }

      try {
        let hidden = getHiddenPostIdsFromSession()
        let stories = await getPastStories(day, hidden)

        return context.render(
          <Document title={`Past | ${day} | Remix Hacker News`}>
            <Feed stories={stories} />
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
