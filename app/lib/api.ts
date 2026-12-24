import type { Cache, CacheEntry } from "@epic-web/cachified"
import { cachified, totalTtl } from "@epic-web/cachified"
import { throwIfHttpError } from "fetch-extras"
import { LRUCache } from "lru-cache"
import * as s from "remix/data-schema"
import timeago from "time-ago"

/* lru cache is not part of this package but a simple non-persistent cache */
const lruInstance = new LRUCache<string, CacheEntry>({ max: 1000 })

const lru: Cache = {
  set(key, value) {
    let ttl = totalTtl(value?.metadata)
    return lruInstance.set(key, value, {
      ttl: ttl === Infinity ? undefined : ttl,
      start: value?.metadata?.createdTime,
    })
  },
  get(key) {
    return lruInstance.get(key)
  },
  delete(key) {
    return lruInstance.delete(key)
  },
}

function getUrl(url: string | URL | Request): string {
  if (url instanceof URL) return url.href
  if (url instanceof Request) return url.url
  return url
}

function cachedFetch<T>(url: string | URL | Request, schema: s.Schema<unknown, T>) {
  let key = getUrl(url)
  return cachified({
    key,
    cache: lru,
    async getFreshValue() {
      console.log(`Fetching fresh value for ${key}`)
      let response = await throwIfHttpError(fetch(url))
      let data = await response.json()
      return s.parse(schema, data)
    },
    ttl: 120_000 /* Two minutes */,
    staleWhileRevalidate: 300_000 /* Five minutes */,
  })
}

const PostSchema = s.object({
  by: s.string(),
  descendants: s.optional(s.number()),
  id: s.number(),
  kids: s.optional(s.array(s.number())),
  score: s.number(),
  time: s.number(),
  title: s.string(),
  type: s.enum_(["job", "story", "poll", "pollopt", "comment"]),
  url: s.optional(s.string()),
  text: s.optional(s.string()),
})

const UserSchema = s.object({
  id: s.string(),
  created: s.number(),
  karma: s.number(),
  about: s.optional(s.string()),
  submitted: s.defaulted(s.optional(s.array(s.number())), []),
})

const CommentSchema = s.object({
  by: s.optional(s.string()),
  id: s.number(),
  kids: s.optional(s.array(s.number())),
  parent: s.number(),
  text: s.optional(s.string()),
  time: s.number(),
  type: s.literal("comment"),
})

export type Post = s.InferOutput<typeof PostSchema> & {
  relative_date: string
}

export type Feed = Array<Omit<Post, "text" | "kids"> & { number: number }>

type CommentNoKids = Omit<s.InferOutput<typeof CommentSchema>, "kids">

export type Comment = CommentNoKids & {
  kids: Array<Comment>
  relative_date: string
}

type Endpoint =
  | "/askstories.json"
  | "/topstories.json"
  | "/jobstories.json"
  | "/newstories.json"
  | "/showstories.json"
  | `/user/${string}.json`
  | `/item/${number}.json`
  | (`/${string}.json` & {})

class Api {
  #base_url = "https://hacker-news.firebaseio.com"

  #get_url(path: Endpoint) {
    return new URL(this.#formatPath(path), this.#base_url)
  }

  #formatPath(string: string) {
    let parts = string.split("/")
    if (parts.at(0) !== "v0") parts.unshift("v0")
    return "/" + parts.filter(Boolean).join("/")
  }

  async get_user(username: string) {
    let url = this.#get_url(`/user/${username}.json`)
    url.searchParams.set("print", "pretty")
    let response = await throwIfHttpError(fetch(url))

    let data = await response.json()
    if (data === null) return null
    let user = s.parse(UserSchema, data)
    return { user, posts: [] }
  }

  async get_posts(
    endpoint: Endpoint,
    hidden: Array<number> = [],
    page: number = 1,
    options: { cumulative?: boolean } = {},
  ): Promise<{
    stories: Feed
    has_more: boolean
  }> {
    let url = this.#get_url(endpoint)
    let ids = await cachedFetch(url, s.array(s.number()))

    let perPage = 30
    let start = options.cumulative ? 0 : (page - 1) * perPage
    let end = page * perPage

    let visible = ids.filter((id) => !hidden.includes(id))

    let critical = await Promise.all(
      visible.slice(start, end).map(async (id) => {
        let url = this.#get_url(`/item/${id}.json`)
        return cachedFetch(url, s.nullable(PostSchema))
      }),
    )

    return {
      has_more: visible.length > end,
      stories: critical
        .filter((item) => item !== null)
        .map((item, index) => ({
          number: start + index + 1,
          id: item.id,
          title: item.title,
          url: item.url,
          relative_date: timeago.ago(item.time * 1000),
          type: item.type,
          time: item.time,
          score: item.score,
          by: item.by,
          descendants: item.descendants,
        })),
    }
  }

  async get_post(id: number): Promise<Post | null> {
    let url = this.#get_url(`/item/${id}.json`)
    let story = await cachedFetch(url, s.nullable(PostSchema))
    if (story === null) return null

    return {
      ...story,
      relative_date: timeago.ago(story.time * 1000),
    }
  }

  async get_comments(kids: Array<number> | undefined): Promise<Comment[]> {
    if (!kids) return []
    let comments = await Promise.all(
      kids.map(async (id) => {
        let comment = await this.get_comment(id)
        return { ...comment, kids: await this.get_comments(comment.kids) }
      }),
    )

    return comments.filter(
      (comment) => comment.by != null || comment.text != null || comment.kids.length > 0,
    )
  }

  async get_comment(id: number) {
    let url = this.#get_url(`/item/${id}.json`)
    let comment = await cachedFetch(url, CommentSchema)
    return {
      ...comment,
      relative_date: timeago.ago(comment.time * 1000),
    }
  }
}

export const api = new Api()
