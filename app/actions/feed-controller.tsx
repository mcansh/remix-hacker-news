import { createController } from "remix/router"

import type { FeedEndpoint } from "../lib/api.ts"
import { api } from "../lib/api.ts"
import { getHiddenPostIdsFromSession, hideAction } from "../lib/session.ts"
import { routes } from "../routes.ts"
import { Document } from "../ui/document.tsx"
import { Feed } from "../ui/feed.tsx"

const feedHeadings = {
  ask: "Ask",
  show: "Show",
  jobs: "Jobs",
  newest: "New links",
} as const

export function createFeedController(
  name: "ask" | "show" | "jobs" | "newest",
  endpoint: FeedEndpoint,
  title?: string,
) {
  let feed = routes[name]
  return createController(feed, {
    actions: {
      action() {
        return hideAction(feed.index.href())
      },

      async index(context) {
        let { stories } = await api.get_posts(endpoint, getHiddenPostIdsFromSession())
        return context.render(
          <Document title={title}>
            <Feed stories={stories} heading={feedHeadings[name]} />
          </Document>,
        )
      },
    },
  })
}
