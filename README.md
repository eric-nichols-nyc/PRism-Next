# PRism

PRism helps developers review public GitHub pull requests. The first screen
accepts a URL locally. Preview stays unavailable until the [preview integration](docs/ROADMAP.md#1-preview)
is complete.

## Local development

Use Node.js 24.15 or later in the 24.x line and pnpm. From the repository root, run

```sh
nvm use
pnpm install --frozen-lockfile
pnpm run dev
```

Open [localhost:3000](http://localhost:3000). The home page lives in
`app/page.tsx`. See the [design guide](docs/DESIGN.md) for the submission mockup.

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
