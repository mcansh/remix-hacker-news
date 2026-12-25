# Remix Hacker News

## Run locally

Use Node 24.3 or newer and the pnpm version pinned in `package.json`.

```sh
pnpm install
cp -n .dev.vars.example .dev.vars
pnpm dev
```

Skip the copy if you already have a local `SESSION_SECRET` in `.env` or `.dev.vars`.
Cloudflare uses `.dev.vars` exclusively when it exists. Keep local secrets out of Git.

## Deploy to Cloudflare Workers

Authenticate with the account that owns the `remix-hacker-news` Worker.
Generate a random signing secret of at least 32 characters and set it as [the Worker secret](https://developers.cloudflare.com/workers/configuration/secrets/) `SESSION_SECRET` before the first deployment. Keep the existing
value on subsequent deployments to preserve sessions.

```sh
pnpm exec cf auth login
pnpm exec cf auth whoami
pnpm typecheck
pnpm test
pnpm exec cf deploy --prebuilt --dry-run
pnpm exec cf deploy --prebuilt
```

The test command builds the Worker and client assets. Use `pnpm build` to rebuild them separately.

## Tests

Run `pnpm exec playwright install chromium` once after installing dependencies.
Run `pnpm test` to build once and run all suites.

- `pnpm test:unit` runs application unit and direct router tests with Remix and the Oxlint rule tests with Node.
- `pnpm test:oxlint` runs only the Oxlint rule tests.
- `pnpm test:browser` renders components in Chromium without building the Worker.
- `pnpm test:integration` builds the app and tests routes and signed sessions over HTTP in Miniflare.
- `pnpm test:e2e` builds the app and runs the Chromium journeys against Miniflare.

The Worker tests use test-only session secrets and intercept outbound Hacker News requests with local fixtures. They require neither a deployed Worker nor a live Hacker News connection.

Application tests live beside the modules they exercise. Shared fixtures and helpers live in `test/`.

GitHub Actions runs the same suites on pushes to `main` and on pull requests. The workflow installs Node and pnpm with Nub, installs dependencies from the lockfile, builds the app, and runs the unit, Oxlint, integration, browser, and e2e tests.

## Data and sessions

Firebase supplies the live feeds, profiles and discussion threads. Past uses Algolia's
story ranking for a UTC day. Profiles cache only the fields shown on the page.
Discussions load ten top-level threads at a time, including their replies, and fetch
later groups as the reader scrolls.

The signed cookie keeps up to 250 unique hidden IDs for 30 days after the last change.
When longer IDs would exceed the session's size budget, the app drops the oldest first.
