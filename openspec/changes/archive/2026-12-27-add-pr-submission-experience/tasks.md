# Tasks

## 1. Connect the submission form

- [x] 1.1 Define browser-safe Zod schemas for preview success and error responses in `lib/schemas/`. Test with actual Route Handler responses from simulated GitHub fixtures, including nullable fields, structured limits, optional retry timing and malformed payload rejection.
- [x] 1.2 Make `components/pull-request-input.tsx` an interactive form with accessible loading, success and failure feedback. Replace unavailable-state assertions in `app/page.test.tsx` and `e2e/submission.spec.ts`. Verify typing sends nothing, all keyboard and pointer submission paths send exactly one relative JSON POST, and repeated activation while pending causes no duplicate or navigation. Use controlled responses for these tests.
- [x] 1.3 Invalidate the active request and clear feedback on edit. Use deferred responses in component tests to prove that late successes, errors and cleanup cannot overwrite a newer pending or completed request, even after restoring the original URL. Verify resubmission can show fresh commits.
- [x] 1.4 Update the README and API guide to describe the connected form. Verify the documented request and guidance against the handler and remove obsolete claims that Preview is unavailable.

## 2. Present the revision and recovery options

- [x] 2.1 Build the compact preview card following the [design](design.md). Test PR identity, source and target with accessible full SHAs, counts including zeros, missing author and description, and literal markup. Check that no Start review action appears.
- [x] 2.2 Add actionable errors for URL format, public access, exceeded limits, rate limits and temporary failures. Test single and combined custom limits, known and unknown delays, malformed JSON, network failure, edit and successful manual retry. Assert no automatic retry or raw error body appears.

[Implementation is complete](../../../../docs/ROADMAP.md#1-preview) through task 2.2. [Task 2.3 and sections 3 and 4](../../verify-preview-milestone/tasks.md) remain open for milestone 1.
