import * as s from "remix/data-schema"
import timeago from "time-ago"

import type { Feed } from "./api.ts"
import { cachedFetch } from "./cached-fetch.ts"
import { itemIdText } from "./item-id.ts"

const PAGE_SIZE = 30

const StorySchema = s.object({
  objectID: itemIdText,
  author: s.string(),
  title: s.string(),
  created_at_i: s.number(),
  points: s.number(),
  num_comments: s.optional(s.nullable(s.number())),
  url: s.optional(s.nullable(s.string())),
})

const SearchSchema = s.object({
  hits: s.array(StorySchema),
  nbPages: s
    .number()
    .refine((value) => Number.isSafeInteger(value) && value >= 0, "Invalid page count"),
})

function storyUrl(value: string | null | undefined) {
  if (!value) return
  let url = URL.parse(value)
  if (url?.protocol === "https:" || url?.protocol === "http:") return url.href
}

export async function getPastStories(day: string, hidden: Array<number>): Promise<Feed> {
  let start = Date.parse(day) / 1000
  let stories: Feed = []
  let maxPages = Math.ceil((PAGE_SIZE + hidden.length) / PAGE_SIZE)
  for (let page = 0; page < maxPages; page++) {
    let url = new URL("https://hn.algolia.com/api/v1/search")
    url.search = new URLSearchParams({
      tags: "story",
      numericFilters: `created_at_i>=${start},created_at_i<${start + 86400}`,
      attributesToRetrieve: "objectID,author,title,created_at_i,url,points,num_comments",
      hitsPerPage: String(PAGE_SIZE),
      page: String(page),
    }).toString()

    let { hits, nbPages } = await cachedFetch(url, SearchSchema)
    for (let hit of hits) {
      if (hidden.includes(hit.objectID)) continue
      stories.push({
        id: hit.objectID,
        number: stories.length + 1,
        type: "story",
        by: hit.author,
        title: hit.title,
        time: hit.created_at_i,
        relative_date: timeago.ago(hit.created_at_i * 1000),
        score: hit.points,
        descendants: hit.num_comments ?? undefined,
        url: storyUrl(hit.url),
      })
      if (stories.length === PAGE_SIZE) return stories
    }
    if (page + 1 >= nbPages) break
  }
  return stories
}
