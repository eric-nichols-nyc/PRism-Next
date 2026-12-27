# Tasks

## 1. Set up the test suites

- [x] 1.1 Add Vitest, jsdom, React Testing Library and user-event as development dependencies. Configure `pnpm test` for a single run with component tests separate from Playwright. Verify the configuration loads with `pnpm test --passWithNoTests`.
- [x] 1.2 Add Playwright with a local Next.js web server and Chromium projects for 1440 × 900 and 375 × 812. Configure `pnpm run test:e2e`, ignore generated reports and verify the lockfile with `pnpm install --frozen-lockfile`.
- [x] 1.3 Document the Chromium installation command and both suites in the README. Update the test instructions in AGENTS.md to reflect the available scripts. Confirm `pnpm exec playwright install chromium` succeeds.

## 2. Build the submission screen

- [x] 2.1 Update `app/layout.tsx`, the starter icon and `app/globals.css` using the [design](design.md). Add a Playwright first-visit test for the page title and persistent dark theme under a light system preference.
- [x] 2.2 Replace starter content in `app/page.tsx` with the branded header, public repository notice, review heading and static specialist-to-lead diagram. Verify role names and reading order in a component test and check that no active review is indicated.
- [x] 2.3 Add the labelled URL field, example placeholder, focusable unavailable Preview button and associated explanation. Use React Testing Library to verify accessible names, unavailable state, Tab and Shift+Tab order and retained text with `pnpm test`.
- [x] 2.4 Exercise empty, incomplete and valid input with Playwright. Try Enter in the field, a pointer click on the unavailable button and Enter and Space on the focused button. Verify unchanged input and no navigation, reload, outbound submission or fabricated result.
- [x] 2.5 Implement responsive spacing and stacking. In Playwright check the desktop column width and control alignment, then paste and edit a 300-character URL on mobile. Assert control bounds, visible labels and no horizontal page overflow at both sizes.
- [x] 2.6 Style visible keyboard focus and respect reduced motion. Run Playwright with reduced motion enabled and verify immediate focus feedback and readable status and role text at both widths.

## 3. Verify the complete change

- [x] 3.1 Run `pnpm run lint`, `pnpm test`, `pnpm run build` and `pnpm run test:e2e`. Confirm both browser projects run and neither suite needs provider credentials.
- [x] 3.2 Compare the rendered page at both widths with the [submission reference](../../../../docs/DESIGN.md#visual-references). Check text wrapping, diagram order, contrast, keyboard focus and the unavailable explanation against all [six scenarios](specs/pr-submission/spec.md). Record the results.
- [x] 3.3 Once checks pass, mark only change 01 complete in the [roadmap](../../../../docs/ROADMAP.md#1-preview) and verify its link to this OpenSpec record. Keep the preview milestone open for 02 and 03. Run `openspec validate --all --strict` and confirm it passes.

## Verification results

The production build passed all six submission scenarios in Chromium at 1440 × 900 and 375 × 812. ESLint, the build, 2 Vitest tests and 12 Playwright tests passed without provider credentials.

| Scenario | Observed result |
| --- | --- |
| First visit | The header identifies PRism and the public repository restriction. The three specialists precede the lead with no active status. |
| Desktop layout | The dark theme persists with a light system preference. The centered URL row and connected diagram follow the submission reference. |
| Narrow layout | The controls and roles stack without overlap. Pasting and editing a 300-character URL preserves the value without widening the page. Additional checks at 320 and 768 pixels found no horizontal overflow. |
| Keyboard | Tab and Shift+Tab move between the named field and Preview with visible violet outlines. |
| Unavailable preview | The explanation replaces the mockup's example link. Empty, incomplete and valid inputs remain local through click, Enter and Space with no navigation, request or simulated result. |
| Reduced motion | Focus, role labels and availability are visible immediately. The placeholder and field background have a calculated contrast ratio of 6.96 to 1. |
