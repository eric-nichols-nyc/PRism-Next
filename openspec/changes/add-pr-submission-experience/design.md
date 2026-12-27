# Design

## Context

[PullRequestInput](../../../../components/pull-request-input.tsx) currently renders a field and an inactive button. The [Route Handler](../../../../app/api/previews/route.ts) already validates requests, looks up a public PR and applies configured limits. See the [proposal](proposal.md) and [acceptance scenarios](specs/pr-submission/spec.md).

## Goals / Non-Goals

Keep interactive state local to the form and make it clear which revision each displayed result describes. Leave the page shell and review team as Server Components. There is no shared cache, session, confirmation token or user-facing cancellation feature.

## Decisions

### Submit once through a native form

Make the existing input component a Client Component. Handle the form submit event so keyboard and pointer activation take the same path. Prevent navigation and use `noValidate` to avoid inconsistent browser URL errors. Send the field value as JSON to the relative endpoint only on submission. The server remains responsible for URL rules, public access and size limits. Validating on every edit would waste anonymous GitHub requests.

Keep a single view state with four cases. Idle holds no result. Loading replaces any previous result. Success holds the preview with both full SHAs. Failure holds safe guidance. Keep the editable value separate. Announce concise status changes through a persistent live region and associate input corrections with the field. Avoid moving focus or reading the whole description aloud.

### Give each request a distinct identity

Keep the current request's AbortController in a ref. Ignore duplicate submits while it is current. On edit or unmount, invalidate the reference before aborting. On edit return to idle immediately. Check identity after reading the body and before applying any success, error or cleanup. Only the current request can clear its pending state.

Comparing URL strings fails when someone edits A to B and back to A. Aborting alone can race with a response already being parsed. The identity check works even when a test ignores the abort. Aborting the browser request does not guarantee the server stops an outbound GET.

### Render the response as data

Use a small browser-safe Zod schema in `lib/schemas/` for the [public JSON response](../../../../docs/API-CONTRACT.md#implemented-endpoint--post-apipreviews). Test it against actual handler responses. The existing GitHub schema describes a different shape and the lookup imports server-only code. Treat response JSON as unknown until parsed. Handle the HTTP status and known error codes, including the structured size limits and optional delay. Fall back to a short retry message on unknown errors, invalid bodies or network failures. Never display a raw exception or arbitrary response text.

Follow the [preview mockup](../../../../docs/DESIGN.md#visual-references) for the compact card under the field. Keep the field editable in place so editing and refreshing need no separate Edit mode. Omit the mockup's Start review action until 05. Label source and target, show short commit identifiers with full values available in accessible details, and wrap long text. Render strings as text, with clear fallbacks for missing author and description. Preserve the existing dark theme, readable focus and reduced-motion behavior.

### Exercise the real Route Handler in the browser milestone

Playwright interception of the browser POST would bypass validation and the GitHub lookup. For the milestone, preload a test-only fetch fixture in the Node process serving the production build. Match the exact GitHub metadata GET, supply controlled responses and record outbound calls. Reject unexpected external requests. Keep fixture selection outside application code and isolate cases across workers, for example with distinct fixture PR numbers. Set deterministic test limits in the server environment.

Observe browser requests as well as server calls. Require only preview POSTs from the form and the expected metadata GETs from the server. No review endpoint or model client exists yet. Check the request allowlist and absence of review IDs or start actions without introducing a fake runner. Use deferred component responses for precise race timing and browser interception only for browser-specific failures.

## Risks / Trade-offs

- A late error could clear a newer success. Resolve old responses in both orders, including a repeated URL and a still-pending replacement.
- The server and browser payloads could drift. Run response parsing tests with real handler output and exercise both success and failure through the production server.
- A test fixture could hide a live network dependency. Require a recorded fixture match on success and fail tests on unrecognized external calls. Keep the preload confined to the test server command.
