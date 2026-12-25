import type { Handle } from "remix/component"

import type { Feed } from "../lib/api.ts"
import { routes } from "../routes.ts"

type Props = { stories: Feed; hidden?: boolean; heading?: string; headingVisible?: boolean } & (
  | { hasMore?: never; page?: never }
  | { hasMore: boolean; page: number }
)

export function Feed(handle: Handle<Props>) {
  return () => {
    let { hasMore, page, stories, hidden, heading, headingVisible } = handle.props
    let intent = hidden ? "unhide" : "hide"
    return (
      <div className="my-2.5 px-2.5 py-1">
        {heading ? (
          <h1 className={headingVisible ? "px-0 pb-2 text-black" : "sr-only"}>{heading}</h1>
        ) : null}
        <ol className="list-none space-y-2.5" start={stories[0]?.number ?? 1}>
          {stories.map((story) => {
            let commentText = story.descendants === 1 ? "comment" : "comments"
            let pointsText = story.score === 1 ? "point" : "points"

            return (
              <li key={story.id} className="flex space-x-2.5">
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
                        <span className="sr-only"> (opens in new tab)</span>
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
                        <span className="text-sm hover:underline">
                          {new URL(story.url).hostname}
                        </span>
                        )
                      </>
                    ) : null}
                  </div>
                  <div className="text-muted text-subtext">
                    {story.score} {pointsText} by{" "}
                    <a
                      className="hover:underline focus-visible:underline"
                      href={routes.user.href({ username: story.by })}
                    >
                      {story.by}
                    </a>{" "}
                    {story.relative_date}
                    {" | "}
                    <form method="post" className="inline">
                      <input type="hidden" name="id" value={story.id} />
                      <button
                        className="text-muted hover:underline focus-visible:underline"
                        name="intent"
                        value={intent}
                        type="submit"
                        aria-label={`${hidden ? "Unhide" : "Hide"} ${story.title}`}
                      >
                        {intent}
                      </button>
                    </form>
                    {story.descendants != null ? (
                      <>
                        {" | "}
                        <a
                          className="hover:underline focus-visible:underline"
                          href={routes.item.href({ id: story.id })}
                          aria-label={
                            story.descendants === 0
                              ? `Discuss ${story.title}`
                              : `${story.descendants} ${commentText} on ${story.title}`
                          }
                        >
                          {story.descendants === 0
                            ? "discuss"
                            : `${story.descendants} ${commentText}`}
                        </a>
                      </>
                    ) : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>

        {hasMore && page != null ? (
          <a
            href={`?page=${page + 1}`}
            className="ml-8 mt-8 block text-black"
            aria-label="More stories"
            data-rmx-reset-scroll="manual"
          >
            More
          </a>
        ) : null}
      </div>
    )
  }
}
