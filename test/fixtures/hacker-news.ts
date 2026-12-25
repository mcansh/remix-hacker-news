const ids = Array.from({ length: 31 }, (_, i) => 51039008 + i)
const feeds = new Set(["top", "ask", "job", "new", "show"].map((name) => `/v0/${name}stories.json`))
const time = 1700000000

export function hackerNews(url: URL) {
  if (url.origin === "https://hn.algolia.com" && url.pathname === "/api/v1/search") {
    let page = Number(url.searchParams.get("page"))
    let hits = ids.map((id, index) => ({
      objectID: String(id),
      author: "ada",
      created_at_i: time,
      title: `Story ${index + 1}`,
      url: index === 0 ? null : `https://example.org/stories/${id}`,
      points: 10,
      num_comments: 0,
    }))
    return { hits: hits.slice(page * 30, (page + 1) * 30), nbPages: 2 }
  }
  if (url.origin !== "https://hacker-news.firebaseio.com")
    throw new Error(`Unexpected request: ${url}`)
  if (feeds.has(url.pathname)) return ids
  if (url.pathname === "/v0/user/ada.json") {
    return { id: "ada", created: time, karma: 42, about: "<p>hi</p>", submitted: ids }
  }
  if (url.pathname.startsWith("/v0/user/")) return null
  let item = url.pathname.match(/^\/v0\/item\/(\d+)\.json$/)
  if (!item) throw new Error(`Unexpected endpoint: ${url}`)
  let id = Number(item[1])
  if (id === 800) {
    return {
      id,
      by: "ada",
      title: "Busy thread",
      type: "story",
      score: 20,
      time,
      descendants: 21,
      kids: Array.from({ length: 21 }, (_, i) => 801 + i),
      text: `<p><a href="https://example.com/story">example link</a> https://example.com/${"segment/".repeat(40)}</p><pre>${"x".repeat(120)}</pre>`,
    }
  }
  if (id >= 801 && id <= 821) {
    return {
      id,
      by: "ada",
      type: "comment",
      time,
      parent: 800,
      text: `<p style="min-height:20rem">Reply ${id - 800}</p>`,
    }
  }
  let index = ids.indexOf(id)
  if (index !== -1) {
    return {
      id,
      by: "ada",
      time,
      title: `Story ${index + 1}`,
      type: "story",
      score: 10,
      descendants: index === 0 ? 2 : 0,
      kids: index === 0 ? [101, 103] : [],
    }
  }
  let comment = { id, type: "comment", time, parent: ids[0] }
  if (id === 101) return { ...comment, by: "grace", text: "First comment", kids: [102] }
  if (id === 102) return { ...comment, parent: 101, by: "ada", text: "Nested reply" }
  if (id === 103) return { ...comment, deleted: true }
  return null
}
