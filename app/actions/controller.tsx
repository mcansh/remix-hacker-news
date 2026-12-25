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

const THREADS_PER_FRAME = 10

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
              <div className="hn-html mt-2 text-black" innerHTML={unsafeHTML(story.text)} />
            ) : null}

            {story.kids?.length ? (
              <Frame
                src={routes.comments.href({ id: story.id })}
                name="comments"
                fallback={
                  <div className="mt-4" role="status" aria-live="polite">
                    Loading Comments...
                  </div>
                }
              />
            ) : null}
          </div>
        </Document>,
      )
    },

    async comments(context) {
      let story = await getStory(context.params.id)
      if (!story) return new Response("Not Found", { status: 404 })
      let ids = [...new Set(story.kids)]
      let cursor = context.url.searchParams.get("after")
      let start = 0
      if (cursor !== null) {
        let after = parseSafe(itemIdText, cursor)
        if (!after.success) return new Response("Invalid comment ID", { status: 400 })
        start = ids.indexOf(after.value) + 1
        if (!start) return new Response("Not Found", { status: 404 })
      }
      let end = start + THREADS_PER_FRAME
      let comments = await api.get_comments(ids.slice(start, end))
      let next =
        end < ids.length
          ? routes.comments.href(
              { id: story.id },
              { searchParams: { after: String(ids[end - 1]) } },
            )
          : null
      return context.render(
        <>
          <Comments comments={comments} />
          {next ? (
            <Frame loading="lazy" src={next} fallback={<a href={next}>More comments</a>} />
          ) : null}
        </>,
      )
    },

    async login(context) {
      return context.render(
        <Document title="Login | Remix Hacker News">
          <h1 className="sr-only">Login</h1>
          <p>404 | Not Found</p>
        </Document>,
        { status: 404 },
      )
    },

    async news(context) {
      let id = parseSafe(itemIdText, context.url.searchParams.get("id"))
      if (id.success) return redirect(routes.item.href({ id: id.value }))
      return redirect(routes.home.index.href())
    },

    async submit(context) {
      return context.render(
        <Document title="Submit | Remix Hacker News">
          <Feed stories={[]} heading="Submit" />
        </Document>,
      )
    },

    async user(context) {
      let user = await api.get_user(context.params.username)
      if (!user) return new Response("User not found", { status: 404, statusText: "Not Found" })
      return context.render(
        <Document title={`${user.id} | Remix Hacker News`}>
          <div>
            <h1>user: {user.id}</h1>
            <div>
              created:{" "}
              {new Date(user.created * 1000).toLocaleDateString("en-US", {
                month: "long",
                day: "2-digit",
                year: "numeric",
              })}
            </div>
            <div>karma: {user.karma}</div>
            <div>
              <p>about:</p>
              {user.about ? <div innerHTML={unsafeHTML(user.about)} /> : null}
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
      <ul className="mt-4 list-none space-y-4" style={{ marginLeft }}>
        {comments.map((comment) => (
          <li key={comment.id}>
            <p>
              {comment.by} {comment.relative_date}
            </p>
            {comment.text ? (
              <div className="hn-html text-black" innerHTML={unsafeHTML(comment.text)} />
            ) : null}
            {comment.kids == undefined || comment.kids.length === 0 ? null : (
              <Comments comments={comment.kids} depth={depth + 1} />
            )}
          </li>
        ))}
      </ul>
    )
  }
}
