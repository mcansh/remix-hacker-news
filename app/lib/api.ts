import * as s from "remix/data-schema"
import timeago from "time-ago"

import { cachedFetch } from "./cached-fetch.ts"
import { itemId } from "./item-id.ts"
import { storyUrl } from "./story-url.ts"

const PostSchema = s.object({
  by: s.string(),
  descendants: s.optional(s.number()),
  id: itemId,
  kids: s.optional(s.array(itemId)),
  score: s.number(),
  time: s.number(),
  title: s.string(),
  type: s.enum_(["job", "story", "poll"]),
  url: s.optional(s.string()).transform(storyUrl),
  text: s.optional(s.string()),
})

const UserSchema = s.object({
  id: s.string(),
  created: s.number(),
  karma: s.number(),
  about: s.optional(s.string()),
})

const CommentSchema = s.object({
  by: s.optional(s.string()),
  id: itemId,
  kids: s.optional(s.array(itemId)),
  parent: itemId,
  text: s.optional(s.string()),
  time: s.number(),
  type: s.literal("comment"),
})

const UnavailableSchema = s
  .object({
    id: itemId,
    kids: s.optional(s.array(itemId)),
    dead: s.optional(s.boolean()),
    deleted: s.optional(s.boolean()),
  })
  .refine((item) => item.dead === true || item.deleted === true, "Expected a dead or deleted item")
  .transform((item) => ({ type: "unavailable" as const, kids: item.kids }))

const ItemSchema = s.nullable(
  s.union([
    UnavailableSchema,
    PostSchema,
    CommentSchema,
    s.object({ id: itemId, type: s.literal("pollopt") }),
  ]),
)

export type Post = s.InferOutput<typeof PostSchema> & {
  relative_date: string
}

export type Feed = Array<Omit<Post, "text" | "kids"> & { number: number }>

type CommentNoKids = Omit<s.InferOutput<typeof CommentSchema>, "kids">

export type Comment = CommentNoKids & {
  kids: Array<Comment>
  relative_date: string
}

export type FeedEndpoint =
  | "/askstories.json"
  | "/topstories.json"
  | "/jobstories.json"
  | "/newstories.json"
  | "/showstories.json"

type Endpoint = FeedEndpoint | `/user/${string}.json` | `/item/${number}.json`

class Api {
  #get_url(path: Endpoint) {
    return new URL(`https://hacker-news.firebaseio.com/v0${path}`)
  }

  #get_item(id: number) {
    return cachedFetch(this.#get_url(`/item/${id}.json`), ItemSchema)
  }

  async get_user(username: string) {
    let url = this.#get_url(`/user/${encodeURIComponent(username)}.json`)
    return cachedFetch(url, s.nullable(UserSchema))
  }

  async get_posts(
    endpoint: FeedEndpoint,
    hidden: Array<number> = [],
    page: number = 1,
    options: { cumulative?: boolean } = {},
  ): Promise<{
    stories: Feed
    has_more: boolean
  }> {
    let url = this.#get_url(endpoint)
    let ids = await cachedFetch(url, s.array(itemId))

    let perPage = 30
    let start = options.cumulative ? 0 : (page - 1) * perPage
    let end = page * perPage

    let excluded = new Set(hidden)
    let visible = ids.filter((id) => !excluded.has(id))

    let posts = await Promise.all(visible.slice(start, end).map((id) => this.get_post(id)))

    return {
      has_more: visible.length > end,
      stories: posts
        .filter((item) => item !== null)
        .map((item, index) => ({
          number: start + index + 1,
          id: item.id,
          title: item.title,
          url: item.url,
          relative_date: item.relative_date,
          type: item.type,
          time: item.time,
          score: item.score,
          by: item.by,
          descendants: item.descendants,
        })),
    }
  }

  async get_post(id: number): Promise<Post | null> {
    let story = await this.#get_item(id)
    if (
      !story ||
      story.type === "comment" ||
      story.type === "unavailable" ||
      story.type === "pollopt"
    ) {
      return null
    }

    return {
      ...story,
      relative_date: timeago.ago(story.time * 1000),
    }
  }

  async get_comments(kids: number[] | undefined, seen = new Set<number>()): Promise<Comment[]> {
    if (!kids) return []
    let branches = await Promise.all(
      kids.map(async (id): Promise<Comment[]> => {
        if (seen.has(id)) return []
        seen.add(id)
        let item = await this.#get_item(id)
        if (!item || (item.type !== "comment" && item.type !== "unavailable")) return []
        let replies = await this.get_comments(item.kids, seen)
        if (item.type === "unavailable" || (!item.by && !item.text)) return replies
        return [{ ...item, relative_date: timeago.ago(item.time * 1000), kids: replies }]
      }),
    )
    return branches.flat()
  }
}

export const api = new Api()
