# Tasks

## 1. Connect the submission form

- [x] 1.1 Define browser-safe Zod schemas for preview success and error responses in `lib/schemas/`. Test with actual Route Handler responses from simulated GitHub fixtures, including nullable fields, structured limits, optional retry timing and malformed payload rejection.
- [ ] 1.2 Make `components/pull-request-input.tsx` an interactive form with accessible loading, success and failure feedback. Replace unavailable-state assertions in `app/page.test.tsx` and `e2e/submission.spec.ts`. Verify typing sends nothing, all keyboard and pointer submission paths send exactly one relative JSON POST, and repeated activation while pending causes no duplicate or navigation. Use controlled responses for these tests.
- [ ] 1.3 Invalidate the active request and clear feedback on edit. Use deferred responses in component tests to prove that late successes, errors and cleanup cannot overwrite a newer pending or completed request, even after restoring the original URL. Verify resubmission can show fresh commits.
- [ ] 1.4 Update the README and API guide to describe the connected form. Verify the documented request and guidance against the handler and remove obsolete claims that Preview is unavailable.

## 2. Present the revision and recovery options

- [ ] 2.1 Build the compact preview card following the [design](design.md). Test PR identity, source and target with accessible full SHAs, counts including zeros, missing author and description, and literal markup. Check that no Start review action appears.
- [ ] 2.2 Add actionable errors for URL format, public access, exceeded limits, rate limits and temporary failures. Test single and combined custom limits, known and unknown delays, malformed JSON, network failure, edit and successful manual retry. Assert no automatic retry or raw error body appears.
- [ ] 2.3 Exercise long metadata and error text in both Playwright projects. Preserve the existing theme, layout, tab order and reduced-motion checks. Verify visible focus, readable status updates and no horizontal scrolling through loading, success and failure.

## 3. Verify milestone 1 across changes 01–03

- [ ] 3.1 Configure a test-only GitHub fixture for the production server started by Playwright. Pin limits, isolate request counts between cases and reject unexpected external calls. Verify the browser POST reaches the actual Route Handler and a known fixture records exactly one server GET without credentials.
- [ ] 3.2 Automate both [milestone scenarios](specs/pr-submission/spec.md#requirement-read-only-preview-milestone) on desktop and mobile. Check the matching revision and immediate clearing on edit, then compare HTTP 400 with zero GitHub calls to HTTP 502 with one. Assert only expected requests, no review ID, zero review starts, model calls or writes.
- [ ] 3.3 Document a reproducible browser trace with the fixture URLs and expected counts in the API guide. Run the documented steps and confirm the browser shows the POST while the fixture records the server GET.

## 4. Complete verification

- [ ] 4.1 With Node.js 24 run `pnpm run lint`, `pnpm test`, `pnpm run build`, `pnpm run test:e2e` and `openspec validate --all --strict`. Record results and desktop and mobile observations here against the acceptance scenarios.
- [ ] 4.2 After the checks pass, mark 03 and milestone 1 complete in [the roadmap](../../../../docs/ROADMAP.md#1-preview). Link the verification record and check that the roadmap and README agree on the available workflow.
