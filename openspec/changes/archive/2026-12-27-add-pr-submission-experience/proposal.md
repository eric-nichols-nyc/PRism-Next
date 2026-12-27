# Proposal

## Why

Developers need to check the exact revision and size of a public PR before any review work begins. Change 03 connects the home page to the preview API and makes failures actionable.

## What Changes

- Show loading, preview and errors in place on `/`. Submit the URL to `POST /api/previews` while keeping the field editable.
- Show the PR identity, author, description, source and target branches with their commits, and change counts in a read-only preview.
- Clear the result on any edit. Ignore late responses, even if the developer returns to the same URL.
- Preserve the URL on failure. Explain what to correct, which size limits were exceeded or when to retry.
- Check submission, keyboard access, preview details and error recovery with controlled responses. [Task 2.3](../../verify-preview-milestone/tasks.md) covers the remaining desktop and mobile layout and accessibility checks.

## Capabilities

### New Capabilities

### Modified Capabilities

- `pr-submission` — Replace the temporary unavailable state with explicit submission, current revision display, edit handling and recoverable errors.

## Impact

Change 03 depends on the [submission screen from 01](../../../specs/pr-submission/spec.md) and the [preview API from 02](../../../specs/github-pr-preview/spec.md). It changes the form, adds preview UI, updates component and browser coverage, and refreshes the README and API guide. The existing REST contract, server limits and GitHub access stay unchanged. No new runtime dependency is planned.

The separate [`verify-preview-milestone` change](../../verify-preview-milestone/proposal.md) must pass before [milestone 1](../../../../docs/ROADMAP.md#preview-verification) can close. It owns the end-to-end trace and full verification across 01–03.

Review sessions belong to 04 and the Start review action to 05. This change adds no confirmation, agents, progress stream or persistent state.

## Learning objectives

Follow a preview response from the Route Handler through the browser's Zod schema to the UI. Predict what happens when an old response arrives after an edit, then check which request can update the form.
