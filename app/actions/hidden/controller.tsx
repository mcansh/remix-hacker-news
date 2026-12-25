import { HttpError } from "fetch-extras"
import * as s from "remix/data-schema"
import * as f from "remix/data-schema/form-data"
import { redirect } from "remix/response/redirect"
import { createController } from "remix/router"

import type { Feed as HNFeed } from "../../lib/api.ts"
import { api } from "../../lib/api.ts"
import { removeHiddenPost } from "../../lib/hidden-posts.ts"
import { itemIdText } from "../../lib/item-id.ts"
import { getHiddenPostIdsFromSession } from "../../lib/session.ts"
import { routes } from "../../routes.ts"
import { Document } from "../../ui/document.tsx"
import { Feed } from "../../ui/feed.tsx"

const PAGE_SIZE = 30

const HiddenAction = s.union([
  f.object({ intent: f.field(s.literal("unhide")), id: f.field(itemIdText) }),
  f.object({ intent: f.field(s.literal("clear")) }),
])

function hiddenPage(page: number) {
  if (page <= 1) return routes.hidden.index.href()
  return routes.hidden.index.href(undefined, { searchParams: { page: String(page) } })
}

function currentPage(url: URL, count: number) {
  let page = Number(url.searchParams.get("page"))
  if (!Number.isSafeInteger(page) || page < 1) return 1
  return Math.min(page, Math.max(1, Math.ceil(count / PAGE_SIZE)))
}

export const hiddenController = createController(routes.hidden, {
  actions: {
    action(context) {
      let result = s.parseSafe(HiddenAction, context.formData)
      if (!result.success) return redirect(routes.hidden.index.href())
      if (result.value.intent === "clear") {
        context.session.unset("hidden")
        return redirect(routes.hidden.index.href())
      }

      let hidden = removeHiddenPost(getHiddenPostIdsFromSession(), result.value.id)
      context.session.set("hidden", hidden)
      return redirect(hiddenPage(currentPage(context.url, hidden.length)))
    },

    async index(context) {
      let hidden = getHiddenPostIdsFromSession()
      let page = currentPage(context.url, hidden.length)
      let start = (page - 1) * PAGE_SIZE
      let ids = hidden.toReversed().slice(start, start + PAGE_SIZE)
      let hasMore = hidden.length > start + PAGE_SIZE
      let results = await Promise.allSettled(ids.map((id) => api.get_post(id)))
      let missing = new Set<number>()
      let stories: HNFeed = []
      let failed = false

      for (let [index, result] of results.entries()) {
        if (result.status === "rejected") {
          if (result.reason instanceof HttpError && result.reason.response.status === 404) {
            missing.add(ids[index])
          } else {
            failed = true
          }
        } else if (result.value === null) {
          missing.add(ids[index])
        } else {
          stories.push({ ...result.value, number: start + stories.length + 1 })
        }
      }

      if (missing.size) {
        hidden = hidden.filter((id) => !missing.has(id))
        context.session.set("hidden", hidden)
        // Removing stale IDs can move stories into this page or empty the last page.
        if (hasMore || (page > 1 && hidden.length <= start)) {
          return redirect(hiddenPage(currentPage(context.url, hidden.length)))
        }
      }

      return context.render(
        <Document title="Hidden | Remix Hacker News">
          <h1 class="px-8 pt-4 text-black">Hidden stories</h1>
          {hidden.length === 0 ? (
            <p class="px-8 py-4">No hidden stories.</p>
          ) : (
            <>
              <ClearHidden />
              {failed ? (
                <p class="px-8 pt-2">
                  Some hidden stories could not be loaded.{" "}
                  <a class="underline" href={hiddenPage(page)}>
                    Try again
                  </a>
                </p>
              ) : null}
              <Feed stories={stories} hidden />
              <div class="flex gap-4 px-8 pb-4">
                {page > 1 ? (
                  <a href={hiddenPage(page - 1)} data-rmx-reset-scroll="manual">
                    Previous
                  </a>
                ) : null}
                {hasMore ? (
                  <a
                    href={hiddenPage(page + 1)}
                    aria-label="More stories"
                    data-rmx-reset-scroll="manual"
                  >
                    More
                  </a>
                ) : null}
              </div>
            </>
          )}
        </Document>,
      )
    },
  },
})

function ClearHidden() {
  return () => (
    <div class="px-8 pt-4">
      <button type="button" commandfor="clear-hidden" command="show-modal" class="hover:underline">
        clear all
      </button>
      <dialog
        id="clear-hidden"
        aria-labelledby="clear-title"
        class="m-auto max-w-[90vw] border border-primary bg-bg p-4 text-black backdrop:bg-black/40"
      >
        <h2 id="clear-title" class="font-bold">
          Unhide all stories?
        </h2>
        <p class="mt-2">All hidden stories will be visible in your feeds again.</p>
        <div class="mt-4 flex justify-end gap-4 items-center">
          <form method="dialog">
            <button type="submit" class="underline">
              cancel
            </button>
          </form>
          <form method="post" action={routes.hidden.action.href()}>
            <button class="bg-primary px-3 py-1" name="intent" value="clear" type="submit">
              clear all
            </button>
          </form>
        </div>
      </dialog>
    </div>
  )
}
