# PRism API contract

This guide describes how the Next.js UI and Next.js Route Handlers coordinate a
V1 review. The review routes below are proposals. The current create-next-app
scaffold does not yet expose review endpoints.

## Contract ownership

- **Next.js Route Handlers** own the implemented REST contract. Routes live under
  `app/api`. During development the app serves them at
  [http://localhost:3000](http://localhost:3000).
- **OpenSpec** records intended behavior and acceptance scenarios. The change for
  each feature settles its exact routes, validation, error codes, and event payloads.
- **The Next.js server** owns review state and emits progress events. The streaming
  change defines the SSE messages and their tests separately from REST schemas.
- **The Next.js UI** consumes the REST contract and renders the reported state.
  Check UI and server behavior together when the contract changes.

## Shared conventions

Use relative `/api` URLs, JSON for REST, and Server-Sent Events (SSE) for progress.
The Next.js server owns GitHub API access and model calls. Treat review IDs as opaque
and use the same ID for progress and report retrieval.

## Proposed endpoints

| Method and path | Purpose |
| --- | --- |
| `POST /api/previews` | Validate a public PR URL, check limits, and return a preview of the current revision. No review or model call starts here. |
| `POST /api/reviews` | Accept explicit confirmation of a current preview, start work, and return a new review ID. A changed PR requires a fresh preview and confirmation. |
| `GET /api/reviews/{review_id}/events` | Subscribe or reconnect to progress for an existing review. |
| `GET /api/reviews/{review_id}/report` | Fetch the stored, validated report for a completed or partial review. |

## Domain models

| Concept | Meaning |
| --- | --- |
| PR preview | Repository, PR metadata, branches, change counts, and the revision presented for confirmation. |
| Review | One confirmed attempt with a unique ID, reviewed revision, lifecycle state, and specialist coverage. |
| Agent status | Each role is queued, reviewing, completed, or failed. |
| Finding | A validated issue with severity, impact, location at the reviewed revision, and a written recommendation. Specialist drafts stay internal. |
| Report | Review outcome, summary, duration, coverage gaps, and validated findings ordered by severity. |

## Review states

The submission view moves from **Idle** through **Validating** to **Preview**.
The Next.js server creates a review only after confirmation. It moves through
**Initializing**, **Reviewing**, and **Consolidating** before ending in
**Completed**, **Partial**, or **Failed**. Failures can end a run early.

The [outcome matrix](ARCHITECTURE.md#review-outcomes) determines which results
are available. A report can have zero findings even when coverage is partial.

## Errors and recovery

- Explain invalid input, access, size, and rate limits with an actionable next step.
  Include retry timing when known. Keep provider details and credentials private.
- Distinguish an unfinished report, a failed review, and a review lost to expiration
  or restart. None of these is a successful empty report.
- After a temporary disconnect, reconnect to the same review. Retrying a failed review
  or rerunning a finished one revalidates the PR, shows a fresh preview, and
  requires explicit confirmation before creating a new ID.

## SSE conventions

Use `text/event-stream` for progress. Confirmation starts work even with no
subscribers. Each connection begins with the current state, including a terminal
state if the review already ended.
Subsequent updates describe progress and coverage without preliminary findings.

Store the report before announcing a completed or partial outcome. The UI
closes the stream on any terminal outcome and retrieves available reports over
REST. See [system flows](SYSTEM_FLOWS.md) for the interaction sequence.
