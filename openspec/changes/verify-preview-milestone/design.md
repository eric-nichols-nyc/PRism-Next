# Design

## Context

The [submission tests](../../../e2e/submission.spec.ts) intercept the browser POST for predictable UI states. That bypasses the [Route Handler](../../../app/api/previews/route.ts) and its GitHub lookup. The [milestone scenarios](specs/pr-submission/spec.md) need to exercise both.

## Goals / Non-Goals

Observe the browser and server requests separately on the production build. Keep the fixture outside application code. Leave precise race timing and browser-specific failures to the focused tests in 03.

## Decisions

### Check layout with controlled browser responses

For task 2.3, use controlled responses to hold the form in loading, success and failure states. Exercise long metadata and error text at 1440 × 900 and 375 × 812. Keep the existing theme, layout, tab order and reduced-motion checks. Verify visible focus, readable status updates and no horizontal scrolling in each state.

### Simulate GitHub at the server boundary

Let the browser send the real preview POST. Preload a test-only fetch fixture in the Node process serving the [Playwright production build](../../../playwright.config.ts). Pin the preview limits in its environment. Match the exact unauthenticated metadata GET, record it and return controlled data. Reject unexpected external requests. This keeps validation and response parsing in the trace without live credentials.

### Check both sides of the request

Check that the address stays at `/` and that the original document remains loaded. A reload can leave the address unchanged.

Observe the form's requests in the browser and count outbound calls in the server fixture. Only preview POSTs and the expected metadata GETs are allowed. Check for the absence of review IDs and start actions. The request log can expose unexpected model calls or writes without adding a fake review runner.

### Run the milestone suite once

Use the full desktop and mobile Playwright run as the production build and integration check. Record the results alongside the other milestone checks. Keep implementation status separate from [milestone sign-off](../../../docs/ROADMAP.md#preview-verification).

## Risks / Trade-offs

- Desktop and mobile submit the same fixture URLs. Isolate counts per case and project, for example by running the fixture cases serially and resetting the log between cases.
- A stubbed POST could hide a broken server lookup. Require a recorded fixture match on success and on the upstream failure, and zero GETs for invalid input.
- A fixture could mask live traffic. Fail on unrecognized outbound calls and confine the preload to the test server command.
