# Design

## Context

[PullRequestInput](../../../../components/pull-request-input.tsx) submits a URL to the [Route Handler](../../../../app/api/previews/route.ts), which validates requests, looks up a public PR and applies configured limits. See the [proposal](proposal.md) and [acceptance scenarios](specs/pr-submission/spec.md).

## Goals / Non-Goals

Keep interactive state local to the form and make it clear which revision each displayed result describes. Leave the page shell and review team as Server Components. There is no shared cache, session, confirmation token or user-facing cancellation feature.

## Decisions

### Keep preview on the V1 page

Submission, loading, success, failure and editing are states of the same form on `/`. The form calls `/api/previews` in the background. The single-page decision also applies to future review views. Their implementation belongs to later changes.

### Submit once through a native form

Make the existing input component a Client Component. Handle the form submit event so keyboard and pointer activation take the same path. Prevent navigation and use `noValidate` to avoid inconsistent browser URL errors. Send the field value as JSON to the relative endpoint only on submission. The server remains responsible for URL rules, public access and size limits. Validating on every edit would waste anonymous GitHub requests.

Keep a single view state with four cases. Idle holds no result. Loading replaces any previous result. Success holds the preview with both full SHAs. Failure holds safe guidance. Keep the editable value separate. Announce concise status changes through a persistent live region and associate input corrections with the field. Avoid moving focus or reading the whole description aloud.

### Give each request a distinct identity

Keep the current request's AbortController in a ref. Ignore duplicate submits while it is current. On edit or unmount, invalidate the reference before aborting. On edit return to idle immediately. Check identity after reading the body and before applying any success, error or cleanup. Only the current request can clear its pending state.

Comparing URL strings fails when someone edits A to B and back to A. Aborting alone can race with a response already being parsed. The identity check works even when a test ignores the abort. Aborting the browser request does not guarantee the server stops an outbound GET.

### Render the response as data

Use a small browser-safe Zod schema in `lib/schemas/` for the [public JSON response](../../../../docs/API-CONTRACT.md#implemented-endpoint--post-apipreviews). Test it against actual handler responses. The existing GitHub schema describes a different shape and the lookup imports server-only code. Treat response JSON as unknown until parsed. Handle the HTTP status and known error codes, including the structured size limits and optional delay. Fall back to a short retry message on unknown errors, invalid bodies or network failures. Never display a raw exception or arbitrary response text.

Follow the [preview mockup](../../../../docs/DESIGN.md#visual-references) for the compact card under the field. Keep the field editable in place so editing and refreshing need no separate Edit mode. Omit the mockup's Start review action until 05. Label source and target, show short commit identifiers with full values available in accessible details, and wrap long text. Render strings as text, with clear fallbacks for missing author and description. Preserve the existing dark theme, readable focus and reduced-motion behavior.

### Test form behavior with controlled responses

Use deferred component responses for precise race timing and controlled browser responses for submission and recovery. [Milestone verification](../../verify-preview-milestone/design.md) covers long content and accessibility in both Playwright projects, then exercises the real Route Handler and records outbound requests.

## Risks / Trade-offs

- A late error could clear a newer success. Resolve old responses in both orders, including a repeated URL and a still-pending replacement.
- The server and browser payloads could drift. Run response parsing tests with real handler output and cover success and failure through the production server at the milestone.
