# Proposal

## Why

The browser tests supply their own preview responses, so they can pass even if the form and server disagree. [Milestone 1](../../../docs/ROADMAP.md#preview-verification) needs evidence that changes 01–03 work together and keep preview read-only.

## What Changes

- Check long PR details and error messages on desktop and mobile, including keyboard focus, reduced motion and readable status updates.
- Follow a real browser submission through the preview API on desktop and mobile with simulated GitHub responses. Check that the page stays on `/` throughout both scenarios.
- Verify the revision, clearing on edit, error recovery and outbound request counts. Confirm that preview starts no reviews, calls no models and writes nothing to GitHub.
- Document a reproducible trace and record the full milestone checks before closing milestone 1.

## Capabilities

### New Capabilities

### Modified Capabilities

- `pr-submission` — Carry forward the read-only preview milestone requirement and its two end-to-end scenarios from change 03.

## Impact

Verification depends on the submission screen (01), the [preview API](../../specs/github-pr-preview/spec.md) (02) and the connected form (03). It covers Playwright tests, test server setup, the API guide and the roadmap. No application changes, new endpoints, live provider calls or credentials are required.

## Learning objectives

Trace one submission from the browser through the Next.js Route Handler, Zod validation and the server's GitHub fetch back to the UI. Compare an issue URL with malformed GitHub metadata. Predict which case reaches GitHub, then check the request counts and the recovery message in each case.
