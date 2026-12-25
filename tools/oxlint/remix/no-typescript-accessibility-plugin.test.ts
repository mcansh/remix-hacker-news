import { describe, it } from "node:test"

import { RuleTester } from "oxlint/plugins-dev"

import noTypescriptAccessibilityPlugin from "./no-typescript-accessibility-plugin.ts"

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } })

tester.run(
  "no-typescript-accessibility",
  noTypescriptAccessibilityPlugin.rules["no-typescript-accessibility"],
  {
    valid: [
      "class Store { value = 1 }",
      "class Store { #value = 1 }",
      "class Store { constructor() {} }",
      "class Store { private constructor() {} }",
      "class Store { protected constructor() {} }",
    ],
    invalid: [
      {
        code: "class Store { public value = 1 }",
        errors: [
          {
            message: "Use native class fields: omit 'public' and use '#private' for private state.",
          },
        ],
      },
      {
        code: "class Store { private value = 1 }",
        errors: [
          {
            message: "Use native class fields: omit 'public' and use '#private' for private state.",
          },
        ],
      },
      {
        code: "class Store { public read() { return 1 } }",
        errors: [
          {
            message:
              "Use native methods: omit 'public'; for private behavior use '#private' fields/methods.",
          },
        ],
      },
      {
        code: "class Store { public constructor() {} }",
        errors: [{ message: "Omit 'public' on constructors; it's the default." }],
      },
      {
        code: "class Store { constructor(public value: number) {} }",
        errors: [
          {
            message:
              "Avoid TS parameter properties; declare fields explicitly and use '#private' when needed.",
          },
        ],
      },
    ],
  },
)
