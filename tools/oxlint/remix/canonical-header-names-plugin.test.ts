import { describe, it } from "node:test"

import { RuleTester } from "oxlint/plugins-dev"

import canonicalHeaderNamesPlugin from "./canonical-header-names-plugin.ts"

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } })

tester.run("canonical-header-name", canonicalHeaderNamesPlugin.rules["canonical-header-name"], {
  valid: [
    'headers.get("ETag")',
    'headers.set("Content-Type", "text/plain")',
    'new Headers({ ETag: "abc" })',
    'new Headers({ "Content-Type": "text/plain" })',
    'new Headers({ "Content-Type": contentType })',
    'fetch("/", { headers: { "Content-Type": "text/plain" } })',
    'map.get("etag")',
    "headers.get(name)",
  ],
  invalid: [
    {
      code: 'headers.get("etag")',
      output: 'headers.get("ETag")',
      errors: [{ message: "Use canonical HTTP header name 'ETag'." }],
    },
    {
      code: "headers.set('content-type', 'text/plain')",
      output: "headers.set('Content-Type', 'text/plain')",
      errors: [{ message: "Use canonical HTTP header name 'Content-Type'." }],
    },
    {
      code: 'new Headers({ etag: "abc" })',
      output: 'new Headers({ ETag: "abc" })',
      errors: [{ message: "Use canonical HTTP header name 'ETag'." }],
    },
    {
      code: 'new Headers({ "content-type": "text/plain" })',
      output: 'new Headers({ "Content-Type": "text/plain" })',
      errors: [{ message: "Use canonical HTTP header name 'Content-Type'." }],
    },
    {
      code: 'new Headers({ "content-type": contentType })',
      output: 'new Headers({ "Content-Type": contentType })',
      errors: [{ message: "Use canonical HTTP header name 'Content-Type'." }],
    },
    {
      code: "new Headers({ etag })",
      output: "new Headers({ ETag: etag })",
      errors: [{ message: "Use canonical HTTP header name 'ETag'." }],
    },
    {
      code: 'fetch("/", { headers: { etag } })',
      output: 'fetch("/", { headers: { ETag: etag } })',
      errors: [{ message: "Use canonical HTTP header name 'ETag'." }],
    },
  ],
})
