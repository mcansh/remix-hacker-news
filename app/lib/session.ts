import { env as workerEnv } from "cloudflare:workers"
import { createCookie } from "remix/cookie"
import * as s from "remix/data-schema"
import * as c from "remix/data-schema/coerce"
import * as f from "remix/data-schema/form-data"
import { getContext } from "remix/middleware/async-context"
import { redirect } from "remix/response/redirect"
import { createCookieSessionStorage } from "remix/session-storage/cookie"

import { parseEnv } from "./env.ts"
import { addHiddenPost } from "./hidden-posts.ts"

export const sessionCookie = createCookie("__session", {
  secrets: parseEnv(workerEnv).SESSION_SECRETS,
  secure: true,
  sameSite: "lax",
  httpOnly: true,
  path: "/",
  maxAge: 60 * 60 * 24, // 24 hours
})

export const sessionStorage = createCookieSessionStorage()

const HIDE_POST_SCHEMA = f.object({
  intent: f.field(s.literal("hide")),
  id: f.field(c.number()),
})

export const HIDDEN_POSTS_SCHEMA = s.defaulted(s.optional(s.array(s.number())), [])

export function getHiddenPostIdsFromSession(): Array<number> {
  let context = getContext()

  let hidden = context.session.get("hidden") || []
  let validatedHidden = s.parseSafe(HIDDEN_POSTS_SCHEMA, hidden)

  if (validatedHidden.success === false) return []

  return validatedHidden.value ?? []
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

  switch (result.value.intent) {
    case "hide": {
      let hidden = addHiddenPost(getHiddenPostIdsFromSession(), result.value.id)
      context.session.set("hidden", hidden)
      return redirect(returnTo)
    }

    default: {
      console.error("Invalid intent", result.value.intent)
      return redirect(returnTo)
    }
  }
}
