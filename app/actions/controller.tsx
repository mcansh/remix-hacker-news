import type { Handle } from "remix/component"
import { Frame, unsafeHTML } from "remix/component"
import { parseSafe } from "remix/data-schema"
import { redirect } from "remix/response/redirect"
import { createController } from "remix/router"

import type { Comment } from "../lib/api.ts"
import { api } from "../lib/api.ts"
import { itemIdText } from "../lib/item-id.ts"
import { routes } from "../routes.ts"
import { Document } from "../ui/document.tsx"
import { Feed } from "../ui/feed.tsx"

function getStory(param: string) {
  let id = parseSafe(itemIdText, param)
  return id.success ? api.get_post(id.value) : null
}

export const controller = createController(routes, {
  actions: {
    async item(context) {
      let story = await getStory(context.params.id)
      if (!story) return new Response("Not Found", { status: 404 })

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
              src={routes.comments.href({ id: story.id })}
              name="comments"
              fallback={<div className="mt-4">Loading Comments...</div>}
            />
          </div>
        </Document>,
      )
    },

    async comments(context) {
      let story = await getStory(context.params.id)
      if (!story) return new Response("Not Found", { status: 404 })
      let kids = await api.get_comments(story.kids)

      return context.render(<Comments comments={kids} />)
    },

    async login() {
      return new Response("404 | Not Found", { status: 404 })
    },

    async news(context) {
      let id = parseSafe(itemIdText, context.url.searchParams.get("id"))
      if (id.success) return redirect(routes.item.href({ id: id.value }))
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
      if (!result) return new Response("User not found", { status: 404, statusText: "Not Found" })
      return context.render(
        <Document title={`${result.user.id} | Remix Hacker News`}>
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
