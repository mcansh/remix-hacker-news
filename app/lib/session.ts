import { createCookie } from "remix/cookie"
import * as s from "remix/data-schema"
import * as f from "remix/data-schema/form-data"
import { getContext } from "remix/middleware/async-context"
import { redirect } from "remix/response/redirect"
import { createCookieSessionStorage } from "remix/session-storage/cookie"

import { addHiddenPost } from "./hidden-posts.ts"
import { itemId, itemIdText } from "./item-id.ts"

export function createSessionCookie(secrets: string[]) {
  return createCookie("__session", {
    secrets,
    secure: true,
    sameSite: "lax",
    httpOnly: true,
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  })
}

export const sessionStorage = createCookieSessionStorage()

const HIDE_POST_SCHEMA = f.object({
  intent: f.field(s.literal("hide")),
  id: f.field(itemIdText),
})

const HIDDEN_POSTS_SCHEMA = s.array(itemId)

export function getHiddenPostIdsFromSession(): Array<number> {
  let context = getContext()

  let result = s.parseSafe(HIDDEN_POSTS_SCHEMA, context.session.get("hidden"))
  return result.success ? result.value : []
}

export function hideAction(returnTo: string) {
  let context = getContext()
  if (context.method !== "POST") {
    return redirect(returnTo)
  }

  let result = s.parseSafe(HIDE_POST_SCHEMA, context.formData)

  if (result.success === false) {
    return redirect(returnTo)
  }

  let hidden = addHiddenPost(getHiddenPostIdsFromSession(), result.value.id)
  context.session.set("hidden", hidden)
  return redirect(returnTo)
}
