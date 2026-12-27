# Proposal

## Why

The home page still shows the Next.js starter. [Roadmap change 01](../../../../docs/ROADMAP.md#1-preview) gives developers a place to enter a public GitHub pull request URL and lets us check the layout and keyboard flow before the preview API exists.

## What Changes

- Replace the starter page and metadata with a dark, responsive PRism submission screen. Explain how three specialists and a lead reviewer work together.
- Provide a labelled URL field and a keyboard-reachable Preview button. Explain why preview is unavailable until the integration lands. Entering a URL stays local.
- Cover keyboard navigation, narrow screens, long URLs and reduced motion with component and browser tests.

## Capabilities

### New Capabilities

- `pr-submission` — How developers identify the supported input, enter a pull request URL and reach the preview action.

### Modified Capabilities

## Impact

- No prerequisite change. Reuse the App Router, Tailwind and Geist fonts. Work touches the home page, layout, global styles and submission UI.
- Introduce Vitest, React Testing Library and Playwright as development tools with pnpm scripts and separate test suites.
- Change 02 owns GitHub access and validation. Change 03 connects the form and completes the preview milestone. Confirmation, review execution, live status and reports remain outside this change.

## Learning objectives

Use a component test to trace focus and a real browser to check layout. Explain why a keyboard test can pass even when the Preview button sits off-screen.
