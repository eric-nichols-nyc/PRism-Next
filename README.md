# PRism

PRism gives you a read-only preview of a public GitHub pull request. Preview
never starts a review, calls a model, or writes to GitHub.

## Local development

Use Node.js 24.15 or later in the 24.x line and pnpm. From the repository root, run

```sh
nvm use
pnpm install --frozen-lockfile
pnpm run dev
```

The home page lives in `app/page.tsx`. See the [design guide](docs/DESIGN.md)
for the submission mockup.

## Preview a pull request

Open [localhost:3000](http://localhost:3000) and paste a public PR URL like
`https://github.com/owner/repo/pull/123`. Typing or pasting sends nothing.
Press Enter or select **Preview** to submit the URL to
[`POST /api/previews`](docs/API-CONTRACT.md#request).

After loading, the page shows the repository and PR number, short source and
target commit IDs, changed files, additions, and deletions. Edit the URL to
clear the result. Even if you restore the original URL, submit again to see
the latest revision.

If the lookup fails, the form keeps the URL and explains what to check or
when to try again. It shows each exceeded size limit and any retry delay
GitHub provides. Edit the URL to clear the message or select **Preview**
to retry. See the [recovery steps](docs/API-CONTRACT.md#failures) for details.

## Preview limits

The server uses these defaults when the variables are unset. To override either
one locally, set it in `.env.local` at the repository root and restart Next.js.

| Server variable | Default | What it counts |
| --- | ---: | --- |
| `PRISM_MAX_CHANGED_FILES` | 50 | Files changed in the PR |
| `PRISM_MAX_CHANGED_LINES` | 2,000 | Additions plus deletions |

Use positive whole numbers written as decimal digits, such as `2000`. A blank
or invalid value stops preview before any GitHub request. The server log names
the setting to fix. The browser receives a generic `preview_unavailable` error.

## Checks

- `pnpm run lint` runs ESLint.
- `pnpm test` runs Vitest once. Component tests use React Testing Library and jsdom for keyboard interactions and accessible names.
- `pnpm run build` type-checks and builds the production app.

Install Chromium once and again after Playwright upgrades, then run the browser suite.

```sh
pnpm exec playwright install chromium
pnpm run test:e2e
```

Playwright builds the app, starts a temporary production server on
`127.0.0.1:3175` and checks the page at 1440 × 900 and 375 × 812. Leave that
port free. Unlike jsdom, Chromium computes layout, so these tests can catch a
focusable button that falls outside the viewport. Neither suite needs GitHub
or model credentials.
