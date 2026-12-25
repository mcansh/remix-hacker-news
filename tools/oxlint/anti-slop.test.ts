import { describe, it } from "node:test"

import { RuleTester } from "oxlint/plugins-dev"

import { noChainedTypeAssertionsRule } from "./anti-slop/rules/no-chained-type-assertions.ts"
import { noConditionalEmptyObjectSpreadRule } from "./anti-slop/rules/no-conditional-empty-object-spread.ts"
import { noKnownValueWideningRule } from "./anti-slop/rules/no-known-value-widening.ts"
import { noModuleMockingRule } from "./anti-slop/rules/no-module-mocking.ts"
import { noObjectParametersRule } from "./anti-slop/rules/no-object-parameters.ts"
import { noReflectApplyRule } from "./anti-slop/rules/no-reflect-apply.ts"
import { noReflectGetRule } from "./anti-slop/rules/no-reflect-get.ts"
import { noRuntimeTypeofRule } from "./anti-slop/rules/no-runtime-typeof.ts"
import { noForbiddenTermInSymbolNamesRule } from "./anti-slop/rules/no-shape-in-symbol-names.ts"
import { noUnknownParametersRule } from "./anti-slop/rules/no-unknown-parameters.ts"
import { noUnknownReturnsRule } from "./anti-slop/rules/no-unknown-returns.ts"
import { noUnknownTypeAliasesRule } from "./anti-slop/rules/no-unknown-type-aliases.ts"
import { noUnsafeDictionaryTypeRule } from "./anti-slop/rules/no-unsafe-dictionary-type.ts"
import { noWidenThenAssertRule } from "./anti-slop/rules/no-widen-then-assert.ts"
import { requireSafetyCommentForTypeAssertionRule } from "./anti-slop/rules/require-safety-comment-for-type-assertion.ts"

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } })

tester.run("no-chained-type-assertions", noChainedTypeAssertionsRule, {
  valid: ["let value = input as string", "let value = input as const"],
  invalid: [
    {
      code: "let value = input as unknown as string",
      errors: [{ messageId: "chained" }],
    },
  ],
})

tester.run("no-conditional-empty-object-spread", noConditionalEmptyObjectSpreadRule, {
  valid: ["let value = { ...(ready ? extras : more) }"],
  invalid: [
    {
      code: "let value = { ...(ready ? extras : {}) }",
      errors: [{ messageId: "avoid" }],
    },
    {
      code: "let value = { ...(ready ? {} : extras) }",
      errors: [{ messageId: "avoid" }],
    },
  ],
})

tester.run("no-known-value-widening", noKnownValueWideningRule, {
  valid: ["let value = 'ready'", "let value = { id: '1' } satisfies { id: string }"],
  invalid: [
    {
      code: "let value: unknown = 'ready'",
      errors: [{ messageId: "widening" }],
    },
  ],
})

tester.run("no-module-mocking", noModuleMockingRule, {
  valid: ["replaceFetch(fakeFetch)"],
  invalid: [
    {
      code: "vi.mock('./api.ts')",
      errors: [{ messageId: "moduleMock" }],
    },
    {
      code: "jest.mock('./api.ts')",
      errors: [{ messageId: "moduleMock" }],
    },
  ],
})

tester.run("no-object-parameters", noObjectParametersRule, {
  valid: ["function read(value: User) { return value }"],
  invalid: [
    {
      code: "function read(value: object) { return value }",
      errors: [{ messageId: "objectParameter" }],
    },
  ],
})

tester.run("no-reflect-apply", noReflectApplyRule, {
  valid: ["read(value)"],
  invalid: [
    {
      code: "Reflect.apply(read, null, [value])",
      errors: [{ messageId: "reflectApply" }],
    },
  ],
})

tester.run("no-reflect-get", noReflectGetRule, {
  valid: ["user.id"],
  invalid: [
    {
      code: "Reflect.get(user, 'id')",
      errors: [{ messageId: "reflectGet" }],
    },
  ],
})

tester.run("no-runtime-typeof", noRuntimeTypeofRule, {
  valid: ["let kind = schema.parse(value)"],
  invalid: [
    {
      code: "if (typeof value === 'string') read(value)",
      errors: [{ messageId: "runtimeTypeof" }],
    },
  ],
})

tester.run("no-shape-in-symbol-names", noForbiddenTermInSymbolNamesRule, {
  valid: ["let user = { id: '1' }"],
  invalid: [
    {
      code: "let shape = { id: '1' }",
      errors: [{ messageId: "forbiddenSymbolName" }],
    },
  ],
})

tester.run("no-unknown-parameters", noUnknownParametersRule, {
  valid: [
    "function fail(cause: unknown) { return cause }",
    "function read(value: User) { return value }",
  ],
  invalid: [
    {
      code: "function read(value: unknown) { return value }",
      errors: [{ messageId: "unknownParameter" }],
    },
  ],
})

tester.run("no-unknown-returns", noUnknownReturnsRule, {
  valid: ["function read(): User { return user }"],
  invalid: [
    {
      code: "function read(): unknown { return user }",
      errors: [{ messageId: "unknownReturn" }],
    },
    {
      code: "async function read(): Promise<unknown> { return user }",
      errors: [{ messageId: "unknownReturn" }],
    },
  ],
})

tester.run("no-unknown-type-aliases", noUnknownTypeAliasesRule, {
  valid: ["type User = { id: string }"],
  invalid: [
    {
      code: "type Payload = unknown",
      errors: [{ messageId: "unknownAlias" }],
    },
  ],
})

tester.run("no-unsafe-dictionary-type", noUnsafeDictionaryTypeRule, {
  valid: ["let users: Record<string, User> = {}", "let users: { [id: string]: User } = {}"],
  invalid: [
    {
      code: "let users: Record<string, unknown> = {}",
      errors: [{ messageId: "unsafeDictionary" }],
    },
    {
      code: "let users: { [id: string]: unknown } = {}",
      errors: [{ messageId: "unsafeDictionary" }],
    },
  ],
})

tester.run("no-widen-then-assert", noWidenThenAssertRule, {
  valid: ["function read() { let value = 'ready'; return value }"],
  invalid: [
    {
      code: "function read() { const value: unknown = 'ready'; return value as string }",
      errors: [{ messageId: "widenThenAssert" }],
    },
  ],
})

tester.run("require-safety-comment-for-type-assertion", requireSafetyCommentForTypeAssertionRule, {
  valid: [
    "let value = input as const",
    "// SAFETY: parsed at the request boundary.\nlet value = input as string",
  ],
  invalid: [
    {
      code: "let value = input as string",
      errors: [{ messageId: "missingSafetyComment" }],
    },
  ],
})
