import type { Handle } from "remix/component"

import type { Feed } from "../lib/api.ts"
import { routes } from "../routes.ts"

type Props = { stories: Feed; hidden?: boolean } & (
  | { hasMore?: never; page?: never }
  | { hasMore: boolean; page: number }
)

export function Feed(handle: Handle<Props>) {
  return () => {
    let { hasMore, page, stories, hidden } = handle.props
    let intent = hidden ? "unhide" : "hide"
    return (
      <div className="my-2.5 space-y-2.5 px-2.5 py-1">
        {stories.map((story) => {
          let commentText = story.descendants === 1 ? "comment" : "comments"
          let pointsText = story.score === 1 ? "point" : "points"

          return (
            <div key={story.id} className="flex space-x-2.5">
              <span className="text-sm">{story.number}.</span>
              <div>
                <div>
                  {story.url ? (
                    <a
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mr-2 inline-block text-black"
                      href={story.url}
                    >
                      {story.title}
                    </a>
                  ) : (
                    <a
                      className="mr-2 inline-block text-black"
                      href={routes.item.href({ id: story.id })}
                    >
                      {story.title}
                    </a>
                  )}
                  {story.url ? (
                    <>
                      (
                      <span className="text-sm hover:underline">{new URL(story.url).hostname}</span>
                      )
                    </>
                  ) : null}
                </div>
                <div className="text-neutral-400 text-subtext">
                  {story.score} {pointsText} by{" "}
                  <a className="hover:underline" href={routes.user.href({ username: story.by })}>
                    {story.by}
                  </a>{" "}
                  {story.relative_date}
                  {" | "}
                  <form method="post" className="inline">
                    <input type="hidden" name="id" value={story.id} />
                    <button
                      className="text-neutral-400 hover:underline"
                      name="intent"
                      value={intent}
                      type="submit"
                    >
                      {intent}
                    </button>
                  </form>
                  {story.descendants != null ? (
                    <>
                      {" | "}
                      <a className="hover:underline" href={routes.item.href({ id: story.id })}>
                        {story.descendants === 0
                          ? "discuss"
                          : `${story.descendants} ${commentText}`}
                      </a>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          )
        })}

        {hasMore && page != null ? (
          <a href={`?page=${page + 1}`} className="ml-8 mt-8 block text-black">
            More
          </a>
        ) : null}
      </div>
    )
  }
}
