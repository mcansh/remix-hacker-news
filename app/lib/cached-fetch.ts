import type { Cache, CacheEntry } from "@epic-web/cachified"
import { cachified, totalTtl } from "@epic-web/cachified"
import { throwIfHttpError } from "fetch-extras"
import { LRUCache } from "lru-cache"
import * as s from "remix/data-schema"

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

export function cachedFetch<T>(url: URL, schema: s.Schema<unknown, T>) {
  let key = url.href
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
