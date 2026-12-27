# Proposal

## Why

PRism can look up a public pull request, but the home page still tells developers that Preview is unavailable. Connecting the two completes [milestone 1](../../../../docs/ROADMAP.md#vertical-slices-and-end-to-end-milestones) so a developer can check the exact revision and size of a PR before any review work begins.

## What Changes

- Enable Preview on the home page. Submit the URL to `POST /api/previews` and show loading feedback while keeping the field editable.
- Show the PR identity, author, description, source and target branches with their commits, and change counts in a read-only preview.
- Clear the result on any edit. Ignore late responses, even if the developer returns to the same URL.
- Preserve the URL on failure. Explain what to correct, which size limits were exceeded or when to retry.
- Verify the full browser-to-server flow at desktop and mobile widths with simulated GitHub responses and zero review starts or model calls.

## Capabilities

### New Capabilities

### Modified Capabilities

- `pr-submission` — Replace the temporary unavailable state with explicit submission, current revision display, edit handling and recoverable errors.

## Impact

Change 03 depends on the [submission screen from 01](../../../specs/pr-submission/spec.md) and the [preview API from 02](../../../specs/github-pr-preview/spec.md). It changes the form, adds preview UI, updates component and browser coverage, and refreshes the README and API guide. The existing REST contract, server limits and GitHub access stay unchanged. No new runtime dependency is planned.

Review sessions belong to 04 and the Start review action to 05. This change adds no confirmation, agents, progress stream or persistent state.

## Learning objectives

Trace one submission from the browser through the Next.js Route Handler, Zod validation and the server's GitHub fetch back to the UI. Compare an issue URL with malformed GitHub metadata. Predict which case reaches GitHub, then check the request counts and the recovery message in each case.
