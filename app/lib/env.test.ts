import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { parseEnv } from "./env.ts"

describe("session secrets", () => {
  let current = "a".repeat(32)
  let previous = "b".repeat(32)

  it("trims each secret and preserves signing order", () => {
    let env = parseEnv({ SESSION_SECRETS: ` ${current} , ${previous} ` })
    assert.deepEqual(env.SESSION_SECRETS, [current, previous])
  })

  it("rejects a missing binding", () => {
    assert.expect(() => parseEnv({})).toThrow()
  })

  it("requires at least 32 characters per secret after trimming", () => {
    assert.deepEqual(parseEnv({ SESSION_SECRETS: current }).SESSION_SECRETS, [current])
    assert
      .expect(() => parseEnv({ SESSION_SECRETS: `${current}, ${previous.slice(1)} ` }))
      .toThrow()
    assert.expect(() => parseEnv({ SESSION_SECRETS: `${current},` })).toThrow()
  })
})
