import { describe, it } from "node:test"

import { RuleTester } from "oxlint/plugins-dev"

import interfacePascalCasePlugin from "./interface-pascal-case-plugin.ts"

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } })

tester.run("interface-pascal-case", interfacePascalCasePlugin.rules["interface-pascal-case"], {
  valid: ["interface User { id: string }", "interface HTTPClient { url: string }"],
  invalid: [
    {
      code: "interface user { id: string }",
      errors: [{ message: "Interface names must use PascalCase." }],
    },
    {
      code: "interface user_profile { id: string }",
      errors: [{ message: "Interface names must use PascalCase." }],
    },
    {
      code: "interface User_Profile { id: string }",
      errors: [{ message: "Interface names must use PascalCase." }],
    },
  ],
})
