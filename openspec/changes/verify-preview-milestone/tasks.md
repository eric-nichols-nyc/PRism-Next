# Tasks

These tasks continue the numbering from change 03. Start after changes 01–03 are implemented. Milestone 1 stays open until this change passes verification and the results are recorded.

## 2. Check preview layout and accessibility

- [ ] 2.3 Exercise long metadata and error text in both Playwright projects. Preserve the existing theme, layout, tab order and reduced-motion checks. Verify visible focus, readable status updates and no horizontal scrolling through loading, success and failure.

## 3. Verify milestone 1 across changes 01–03

- [ ] 3.1 Configure a test-only GitHub fixture for the production server started by Playwright. Pin limits, isolate request counts between cases and reject unexpected external calls. Verify the browser POST reaches the actual Route Handler and a known fixture records exactly one server GET without credentials.
- [ ] 3.2 Automate both [milestone scenarios](specs/pr-submission/spec.md#requirement-read-only-preview-milestone) on desktop and mobile. Check the matching revision and immediate clearing on edit, then compare HTTP 400 with zero GitHub calls to HTTP 502 with one. Assert only expected requests, no review ID, zero review starts, model calls or writes. Verify that the browser stays on `/` without reloading throughout both scenarios.
- [ ] 3.3 Document a reproducible browser trace with the fixture URLs and expected counts in the API guide. Run the documented steps and confirm the browser shows the POST while the fixture records the server GET.

## 4. Complete verification

- [ ] 4.1 With Node.js 24 run `pnpm run lint`, `pnpm test`, `pnpm run test:e2e` and `openspec validate --all --strict`. Confirm Playwright ran the production build and both complete browser projects. Record the results and desktop and mobile observations here against the acceptance scenarios for 01–03.
- [ ] 4.2 Confirm changes 01–03 are recorded as implemented and all verification above passed. Review the README, API guide and [roadmap](../../../docs/ROADMAP.md#1-preview) for consistency with the verified workflow. Link the verification record in the roadmap and mark milestone 1 complete only after those checks pass.
