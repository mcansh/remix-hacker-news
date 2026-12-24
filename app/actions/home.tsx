import type { Handle } from "remix/component"
import { Frame, unsafeHTML } from "remix/component"
import { redirect } from "remix/response/redirect"
import { createController } from "remix/router"

import type { Comment } from "../lib/api.ts"
import { api } from "../lib/api.ts"
import { hideAction } from "../lib/session.ts"
import { routes } from "../routes.ts"
import { Document } from "../ui/document.tsx"
import { Feed } from "../ui/feed.tsx"

export const askController = createController(routes.ask, {
  actions: {
    action() {
      return hideAction(routes.ask.index.href())
    },

    async index(context) {
      let result = await api.get_posts("/askstories.json", [], 1)
      return context.render(
        <Document title="Ask | Remix Hacker News">
          <Feed stories={result.stories} />
        </Document>,
      )
    },
  },
})

export const frontController = createController(routes.front, {
  actions: {
    action() {
      return hideAction(routes.ask.index.href())
    },

    async index(context) {
      try {
        let result = await api.get_posts("/frontstories.json", [], 1)
        return context.render(
          <Document>
            <Feed stories={result.stories} />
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

export const homeController = createController(routes.home, {
  actions: {
    action() {
      return hideAction(routes.home.index.href())
    },

    async index(context) {
      let pageParam = context.url.searchParams.get("page")

      if (pageParam && pageParam === "1") {
        context.url.searchParams.delete("page")
        return redirect(context.url.toString())
      }

      let page = Number(pageParam) || 1

      let pages = [...Array.from({ length: page }).keys()]
      let result = await Promise.all(
        pages.map((current) => api.get_posts("/topstories.json", [], current + 1)),
      )

      let stories = result.flatMap((p) => p.stories)
      let has_more = result.at(-1)?.has_more ?? false

      return context.render(
        <Document>
          <Feed stories={stories} page={page} hasMore={has_more} />
        </Document>,
      )
    },
  },
})

export const newestController = createController(routes.newest, {
  actions: {
    action() {
      return hideAction(routes.newest.index.href())
    },

    async index(context) {
      let result = await api.get_posts("/newstories.json")

      return context.render(
        <Document title="New Links | Remix Hacker News">
          <Feed stories={result.stories} />
        </Document>,
      )
    },
  },
})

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

export const showController = createController(routes.show, {
  actions: {
    action(context) {
      return hideAction(routes.show.index.href())
    },

    async index(context) {
      let result = await api.get_posts("/showstories.json")
      return context.render(
        <Document title="Show | Remix Hacker News">
          <Feed stories={result.stories} />
        </Document>,
      )
    },
  },
})

export const controller = createController(routes, {
  actions: {
    async item(context) {
      let id = Number.parseInt(context.params.id)

      if (Number.isNaN(id)) {
        return new Response("Not Found", { status: 404, statusText: "Not Found" })
      }

      let story = await api.get_post(id)

      return context.render(
        <Document title={`${story.title} | Remix Hacker News`}>
          <div className="px-4 py-2">
            <h1 className="text-black">{story.title}</h1>

            <p className="text-xs">
              {story.score} {story.score === 1 ? "point" : "points"} by {story.by}{" "}
              {story.relative_date} | {story.descendants}{" "}
              {story.descendants === 1 ? "comment" : "comments"}
            </p>

            {story.text ? (
              <div className="mt-2 text-black" innerHTML={unsafeHTML(story.text)} />
            ) : null}

            <Frame
              src={routes.comments.href({ id })}
              name="comments"
              fallback={<div className="mt-4">Loading Comments...</div>}
            />
          </div>
        </Document>,
      )
    },

    async comments(context) {
      let id = Number.parseInt(context.params.id)

      if (Number.isNaN(id)) {
        return new Response("Not Found", { status: 404, statusText: "Not Found" })
      }

      let story = await api.get_post(id)
      let kids = await api.get_comments(story.kids)

      return context.render(<Comments comments={kids} />)
    },

    async login(context) {
      return new Response("404 | Not Found", { status: 404 })
    },

    async news(context) {
      let id = context.url.searchParams.get("id")
      if (id) return redirect(routes.item.href({ id }))
      return redirect(routes.home.index.href())
    },

    async submit(context) {
      return context.render(
        <Document>
          <Feed stories={[]} />
        </Document>,
      )
    },

    async user(context) {
      let result = await api.get_user(context.params.username)
      return context.render(
        <Document>
          <div>
            <div>user: {result.user.id}</div>
            <div>
              created:{" "}
              {new Date(result.user.created * 1000).toLocaleDateString("en-US", {
                month: "long",
                day: "2-digit",
                year: "numeric",
              })}
            </div>
            <div>karma: {result.user.karma}</div>
            <div>
              <p>about:</p>
              {result.user.about ? <div innerHTML={unsafeHTML(result.user.about)} /> : null}
            </div>
          </div>
        </Document>,
      )
    },
  },
})

function Comments(handle: Handle<{ comments: Array<Comment> | undefined; depth?: number }>) {
  return () => {
    let { comments, depth = 1 } = handle.props
    if (!comments || comments.length === 0) return null
    let marginLeft = depth === 1 ? 0 : depth * 4

    return (
      <div className="mt-4 space-y-4" style={{ marginLeft }}>
        {comments.map((comment) => (
          <div key={comment.id}>
            <p>
              {comment.by} {comment.relative_date}
            </p>
            {comment.text ? (
              <div className="text-black" innerHTML={unsafeHTML(comment.text)} />
            ) : null}
            {comment.kids == undefined || comment.kids.length === 0 ? null : (
              <Comments comments={comment.kids} depth={depth + 1} />
            )}
          </div>
        ))}
      </div>
    )
  }
}
