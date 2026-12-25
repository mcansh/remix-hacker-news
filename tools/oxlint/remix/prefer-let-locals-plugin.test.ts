import { describe, it } from "node:test"

import { RuleTester } from "oxlint/plugins-dev"

import preferLetLocalsPlugin from "./prefer-let-locals-plugin.ts"

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } })

tester.run("prefer-let-locals", preferLetLocalsPlugin.rules["prefer-let-locals"], {
  valid: [
    "const value = 1",
    "export const value = 1",
    "function read() { let value = 1; return value }",
  ],
  invalid: [
    {
      code: "function read() { const value = 1; return value }",
      output: "function read() { let value = 1; return value }",
      errors: [{ message: "Use let for local bindings; reserve const for module scope." }],
    },
    {
      code: "if (ready) { const value = 1 }",
      output: "if (ready) { let value = 1 }",
      errors: [{ message: "Use let for local bindings; reserve const for module scope." }],
    },
  ],
})

tester.run("prefer-const-module-scope", preferLetLocalsPlugin.rules["prefer-const-module-scope"], {
  valid: [
    "const value = 1",
    "let value = 1; value = 2",
    "let value",
    "function read() { let value = 1; return value }",
  ],
  invalid: [
    {
      code: "let value = 1",
      output: "const value = 1",
      errors: [{ message: "Use const for module-scope bindings that are never reassigned." }],
    },
    {
      code: "export let value = 1",
      output: "export const value = 1",
      errors: [{ message: "Use const for module-scope bindings that are never reassigned." }],
    },
  ],
})
