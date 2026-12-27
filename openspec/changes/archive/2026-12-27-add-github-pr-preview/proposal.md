# Proposal

## Why

The submission screen accepts a URL locally. Before a developer can confirm a review, PRism needs to identify the public pull request, show what changed and record which two commits define the proposed review.

## What Changes

- Add `POST /api/previews` as a read-only lookup. Reject invalid input before contacting GitHub.
- Return public PR metadata, source and target branches, head and base commit SHAs, and change counts from one fresh GitHub response.
- Accept up to 50 changed files and 2,000 changed lines (additions plus deletions) by default. Make both limits configurable on the server. Explain how to correct an invalid URL, choose a smaller PR or retry a failed lookup.
- Keep preview independent of review execution. No preview path creates a review, contacts a model or writes to GitHub.

## Capabilities

### New Capabilities

- `github-pr-preview` — Resolve a public GitHub PR URL to current, size-checked metadata or an actionable error.

### Modified Capabilities

## Impact

[Change 02](../../../../docs/ROADMAP.md#1-preview) has no prerequisite. It reuses the existing Next.js App Router and Vitest setup, adds Zod for runtime validation and documents the HTTP contract. Public GitHub reads require no credentials.

The [submission screen](../../../specs/pr-submission/spec.md) keeps its unavailable Preview button. Change 03 connects that screen and completes the preview milestone. Confirmation and session creation belong to change 04. Diffs, file reads and agent work stay outside this change.

## Learning objectives

Trace a request through the Route Handler, Zod, the outbound GitHub request and the response mapper. Compare a bad URL with a malformed GitHub response. Predict which one uses a GitHub request and check the call count in a focused test.
