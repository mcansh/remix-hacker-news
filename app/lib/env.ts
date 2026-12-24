import { env as workerEnv } from "cloudflare:workers"
import * as s from "remix/data-schema"
import { minLength } from "remix/data-schema/checks"

const SESSION_SECRET_SCHEMA = s.string().pipe(minLength(32))

const ENV_SCHEMA = s.object({
  SESSION_SECRETS: s.string().transform((value) => {
    let secrets = value.split(",").map((secret) => secret.trim())
    let validated = s.parseSafe(s.array(SESSION_SECRET_SCHEMA), secrets)
    if (validated.success === false) {
      throw new Error(`one of the defined session secrets failed validation`, {
        cause: validated.issues,
      })
    }

    return validated.value
  }),
})

export const env = s.parse(ENV_SCHEMA, workerEnv)
