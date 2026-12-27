# PRism API contract

The [home page form](../components/pull-request-input.tsx) calls `POST /api/previews`.
Review confirmation, progress streaming, and report retrieval are
[proposed endpoints](#proposed-endpoints).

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

## Implemented endpoint — `POST /api/previews`

The [Route Handler](../app/api/previews/route.ts) returns a snapshot of a public
GitHub pull request. Preview never creates a review, calls a model, or writes to
GitHub. All responses use JSON and `Cache-Control: no-store`.

### Request

Press Enter in the URL field or activate **Preview** to send one JSON POST to
`/api/previews` without leaving the page. The form shows “Loading preview…”
and ignores repeated submissions while the request is pending. When you edit
the URL, the form clears the status and result, aborts any pending browser
request, and ignores late responses. A GitHub lookup already running on the
server may still finish.

Send exactly one field, `url`. The [request parser](../app/api/previews/parse-request.ts)
validates the body with Zod and checks for an HTTPS GitHub PR URL. It accepts
surrounding whitespace, a trailing slash, a query, or a fragment. The examples
below use simulated GitHub data. Use a real public PR URL when running locally.

```http
POST /api/previews HTTP/1.1
Host: localhost:3000
Content-Type: application/json
Content-Length: 47

{"url":"https://github.com/Atlas/web/pull/142"}
```

### Success — HTTP 200

For this example, the [server lookup](../lib/github/lookup-pull-request.ts)
makes one anonymous `GET https://api.github.com/repos/Atlas/web/pulls/142`.
It validates the response with Zod, checks that both repositories are public,
and verifies the PR number and target repository. The handler then checks the
[size limits](../README.md#preview-limits). This example meets both defaults
exactly, with 50 files and 2,000 changed lines (additions plus deletions).

```json
{
  "repository": "Atlas/web",
  "number": 142,
  "title": "Add search",
  "author": "sam",
  "description": "Search **all** pages.",
  "base": { "branch": "main", "sha": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" },
  "head": { "branch": "search", "sha": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb" },
  "changedFiles": 50,
  "additions": 1200,
  "deletions": 800
}
```

`author` and `description` can each be `null`. Treat PR text as untrusted data.
Each preview reads both commit SHAs and the counts again because either branch
can move.

The form [validates the response](../lib/schemas/preview-response.ts) and
shows a [preview card](../components/pull-request-preview.tsx). In this example,
**Source** shows `search` at `bbbbbbb` and **Target** shows `main` at `aaaaaaa`.
Expand either row to see the full commit SHA. The card lists 50 changed files,
1,200 additions and 800 deletions below the description.

### Failures

The form keeps the URL editable and never retries automatically. It uses
the validated `error.code` to explain how to correct the URL, check public
access, choose a smaller PR or retry. Counts come from `error.limits` and
any delay comes from `error.retryAfterSeconds`. The form never displays
the server’s `error.message` directly. Network failures, unknown error codes
and unreadable responses show “Couldn’t load the preview. Please try again.”

**HTTP 400, zero GitHub calls.** An issue URL such as
`https://github.com/Atlas/web/issues/142` fails URL validation before the lookup.

```json
{
  "error": {
    "code": "invalid_pr_url",
    "message": "Use a GitHub pull request URL like https://github.com/owner/repo/pull/123."
  }
}
```

**HTTP 502, one GitHub call.** If GitHub returns malformed JSON, missing fields,
or PR 143 for the requested PR 142, the lookup rejects the response without retrying.

```json
{
  "error": {
    "code": "invalid_github_response",
    "message": "PRism couldn't verify the pull request data. Try previewing it again."
  }
}
```

| HTTP status | Other `error.code` values | Cause and recovery |
| --- | --- | --- |
| 400 | `invalid_request` | Send valid JSON with only a string `url`. |
| 404 | `pr_unavailable` | Check the current URL and public access to both repositories. PRism does not follow redirects. |
| 415 | `unsupported_media_type` | Set `Content-Type: application/json`. |
| 422 | `pr_too_large` | Choose a smaller PR. For each exceeded limit, `error.limits.changedFiles` or `error.limits.changedLines` gives `actual` and `maximum`. |
| 429 | `github_rate_limited` | Retry later. When known, the delay in seconds appears in both `Retry-After` and `error.retryAfterSeconds`. |
| 500 | `preview_unavailable` | The server operator must correct invalid preview limits before retrying. |
| 502 | `github_unavailable` | Retry later after a network or GitHub failure. |
| 504 | `github_timeout` | The ten-second lookup deadline expired. Try previewing again. |

### Reproduce the two validation failures

From the repository root with Node.js 24 and dependencies installed, run the
[Route Handler tests](../app/api/previews/route.test.ts) with simulated GitHub
responses. No server or credentials are needed.

```sh
pnpm test app/api/previews/route.test.ts \
  -t 'invalid PR URL|invalid GitHub data' --reporter=verbose --hideSkippedTests
```

Expect four passing cases. The URL test asserts zero calls to `fetch`. Each of
the three invalid GitHub responses requires exactly one metadata GET.

## Proposed endpoints

| Method and path | Purpose |
| --- | --- |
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
