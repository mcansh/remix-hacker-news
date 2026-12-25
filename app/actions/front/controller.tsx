import { addDays } from "date-fns/addDays"
import { addMonths } from "date-fns/addMonths"
import { addYears } from "date-fns/addYears"
import { format } from "date-fns/format"
import { parseISO } from "date-fns/parseISO"
import { createController } from "remix/router"

import { getPastStories } from "../../lib/algolia.ts"
import { getHiddenPostIdsFromSession, hideAction } from "../../lib/session.ts"
import { routes } from "../../routes.ts"
import { Document } from "../../ui/document.tsx"
import { Feed } from "../../ui/feed.tsx"

function dateLinks(date: Date, direction: 1 | -1, today: Date) {
  let links = [
    { label: "day", target: addDays(date, direction) },
    { label: "month", target: addMonths(date, direction) },
    { label: "year", target: addYears(date, direction) },
  ].filter(({ target }) => direction < 0 || target <= today)

  let separators = links.length === 3 ? ["", ", ", ", or "] : ["", " or "]
  return links.map(({ label, target }, index) => {
    let day = format(target, "yyyy-MM-dd")
    let href = routes.front.index.href(undefined, { searchParams: { day } })
    return (
      <>
        {separators[index]}
        <a
          class="underline"
          href={href}
          aria-label={direction < 0 ? `Go back a ${label}` : `Go forward a ${label}`}
        >
          {label}
        </a>
      </>
    )
  })
}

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
            <div class="pt-4 pb-2 px-8 space-y-2">
              <p>Stories from {format(date, "MMMM d, yyyy")} (UTC)</p>
              <p>
                Go back a {dateLinks(date, -1, today)}.
                {date < today ? <> Go forward a {dateLinks(date, 1, today)}.</> : null}
              </p>
            </div>
            <Feed stories={stories} heading="Past" />
          </Document>,
        )
      } catch (error) {
        return context.render(
          <Document>
            <h1 class="sr-only">Past</h1>
            <p>failed to load front stories</p>
          </Document>,
          { status: 503 },
        )
      }
    },
  },
})
