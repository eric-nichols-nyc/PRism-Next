# Tasks

## 1. Set up the test suites

- [ ] 1.1 Add Vitest, jsdom, React Testing Library and user-event as development dependencies. Configure `pnpm test` for a single run with component tests separate from Playwright. Verify the configuration loads with `pnpm test --passWithNoTests`.
- [ ] 1.2 Add Playwright with a local Next.js web server and Chromium projects for 1440 × 900 and 375 × 812. Configure `pnpm run test:e2e`, ignore generated reports and verify the lockfile with `pnpm install --frozen-lockfile`.
- [ ] 1.3 Document the Chromium installation command and both suites in the README. Update the test instructions in AGENTS.md to reflect the available scripts. Confirm `pnpm exec playwright install chromium` succeeds.

## 2. Build the submission screen

- [ ] 2.1 Update `app/layout.tsx`, the starter icon and `app/globals.css` using the [design](design.md). Add a Playwright first-visit test for the page title and persistent dark theme under a light system preference.
- [ ] 2.2 Replace starter content in `app/page.tsx` with the branded header, public repository notice, review heading and static specialist-to-lead diagram. Verify role names and reading order in a component test and check that no active review is indicated.
- [ ] 2.3 Add the labelled URL field, example placeholder, focusable unavailable Preview button and associated explanation. Use React Testing Library to verify accessible names, unavailable state, Tab and Shift+Tab order and retained text with `pnpm test`.
- [ ] 2.4 Exercise empty, incomplete and valid input with Playwright. Try Enter in the field, a pointer click on the unavailable button and Enter and Space on the focused button. Verify unchanged input and no navigation, reload, outbound submission or fabricated result.
- [ ] 2.5 Implement responsive spacing and stacking. In Playwright check the desktop column width and control alignment, then paste and edit a 300-character URL on mobile. Assert control bounds, visible labels and no horizontal page overflow at both sizes.
- [ ] 2.6 Style visible keyboard focus and respect reduced motion. Run Playwright with reduced motion enabled and verify immediate focus feedback and readable status and role text at both widths.

## 3. Verify the complete change

- [ ] 3.1 Run `pnpm run lint`, `pnpm test`, `pnpm run build` and `pnpm run test:e2e`. Confirm both browser projects run and neither suite needs provider credentials.
- [ ] 3.2 Compare the rendered page at both widths with the [submission reference](../../../docs/DESIGN.md#visual-references). Check text wrapping, diagram order, contrast, keyboard focus and the unavailable explanation against all [six scenarios](specs/pr-submission/spec.md). Record the results.
- [ ] 3.3 Once checks pass, mark only change 01 complete in the [roadmap](../../../docs/ROADMAP.md#1-preview) and verify its link to this OpenSpec record. Keep the preview milestone open for 02 and 03. Run `openspec validate --all --strict` and confirm it passes.
