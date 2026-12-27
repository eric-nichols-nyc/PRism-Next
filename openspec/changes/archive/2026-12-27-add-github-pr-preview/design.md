# Design

## Context

[Change 01](../../../specs/pr-submission/spec.md) supplies an editable field and an unavailable Preview button. The project has no Route Handlers or Zod dependency yet. The [API guide](../../../../docs/API-CONTRACT.md) proposes a REST lookup that can be exercised independently of the browser.

## Goals / Non-Goals

Give change 03 a predictable JSON contract and change 04 a way to repeat the same lookup before confirmation. Keep the lookup stateless. A preview is a snapshot, never proof that a future review is authorized. No UI edits, session store, API token, diff retrieval or orchestration are needed here.

## Decisions

### Trace one request through two validation steps

```text
POST /api/previews   {"url":"https://github.com/Atlas/web/pull/142"}
  -> validate request and extract Atlas/web, 142      invalid -> 400 or 415
  -> GET https://api.github.com/repos/Atlas/web/pulls/142
  -> validate metadata, public access and identity    invalid -> 404 or 502
  -> check files and additions + deletions            too large -> 422
  -> return 200 with the preview
```

Use a thin Node.js Route Handler in `app/api/previews/route.ts`. Keep HTTP parsing and status mapping there. Put the reusable lookup and policy in server-only `lib/github/` and Zod schemas in `lib/schemas/`. Infer types from the schemas. TypeScript assertions alone would accept invalid provider data at runtime. Keep the provider shape separate from the public response so adding a GitHub field cannot expose it to callers.

### Constrain the lookup to one public PR

Require JSON (allow a charset parameter) and a strict object with one string field. Trim outer whitespace. Accept only `https://github.com/{owner}/{repo}/pull/{number}` with optional trailing slash, query or fragment. Match the host case-insensitively. Check the original authority and path before URL normalization can hide credentials, ports, backslashes or dot segments. Restrict owner and repository to single safe name segments. Reject encoded paths and noncanonical numbers including zero, signs, leading zeros and values outside the safe integer range.

Build the [GitHub PR endpoint](https://docs.github.com/en/rest/pulls/pulls#get-a-pull-request) from the validated parts on a constant API origin. Send `Accept: application/vnd.github+json`, `User-Agent: PRism` and `X-GitHub-Api-Version: 2026-03-10`. Use manual redirect handling, no cached reads, no automatic retries and one ten-second abort signal covering the fetch and body read. Return `Cache-Control: no-store` on preview responses. One request gives a consistent pair of SHAs and counts without fetching files.

Use anonymous reads. A token with private access could reveal information outside V1. The trade-off is a [shared anonymous quota](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) of 60 requests per hour per originating IP. Revisit capacity before public launch. Never forward client cookies or authorization headers.

### Map only verified metadata

Accept a 200 response only after checking the PR number, matching `base.repo.full_name` case-insensitively, and confirming public base and source repositories. A fork may have a different head repository. A null head repository indicates an unavailable source. Missing or ill-typed visibility flags are invalid upstream data. Preserve GitHub's canonical repository spelling. No open-state filter is needed for accessible PRs.

| Response field | GitHub source and rule |
| --- | --- |
| `repository`, `number` | Base full name and matching positive PR number |
| `title`, `author`, `description` | Title, user login and plain body text. Preserve a null body or null user as null in the corresponding field. |
| `base`, `head` | Each contains the nonempty branch name from `ref` and the full 40-digit hexadecimal `sha` |
| `changedFiles`, `additions`, `deletions` | Nonnegative safe integers from `changed_files`, `additions` and `deletions` |

Return these fields at the top level. Preserve both SHAs even when branch names match. A second lookup must reflect a base-only change as well as a new head. Change 04 will recheck the pair.

### Make limits explicit

Read `PRISM_MAX_CHANGED_FILES` and `PRISM_MAX_CHANGED_LINES` as positive server-side integers, defaulting to 50 and 2,000 when absent. Reject invalid configuration with a clear server diagnostic and a generic HTTP 500 `preview_unavailable` before a lookup. Never accept overrides in the request. Count both additions and deletions because a rewrite can have a small net change.

At equality the preview succeeds. On excess, include only exceeded dimensions in `error.limits`. For example, a PR with 51 files and fewer than 2,000 changed lines returns HTTP 422 with

```json
{
  "error": {
    "code": "pr_too_large",
    "message": "Choose a smaller pull request with at most 50 changed files.",
    "limits": { "changedFiles": { "actual": 51, "maximum": 50 } }
  }
}
```

Use the same shape for `changedLines`. A PR exceeding both limits gets both entries in one response.

### Translate failures without leaking GitHub responses

Follow the [failure scenarios](specs/github-pr-preview/spec.md). Classify 429 and throttled 403 responses before access failures. A 403 needs rate-limit evidence such as exhausted quota, a retry header or GitHub's secondary-limit message. Prefer valid `Retry-After` seconds, otherwise use the remaining delay until `X-RateLimit-Reset` when `X-RateLimit-Remaining` is zero. Round a future delay up to whole seconds, using a controllable clock. Omit unusable hints. Do not sleep or retry inside the request.

Map redirects, 401, ordinary 403 and 404 to the same public availability error. GitHub [can conceal private resources with a 404](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api). Use locally authored messages. Map unexpected upstream statuses and transport failures to 502, with a separate code for malformed success data. A deadline takes precedence over a parsing error caused by aborting the body read.

## Risks / Trade-offs

- **Moved repositories** — Reject redirects and ask for the current public link. This keeps the outbound destination predictable.
- **Schema drift** — Validate consumed fields and tolerate unrelated additions. Test a malformed response in addition to the successful fixture.
- **Tests hitting the network** — Run handler tests in Vitest's Node environment with a stubbed fetch that rejects unexpected calls. Use the existing browser suite only to confirm the form stays disconnected.

## Migration Plan

Add Zod and the route together. Document the endpoint and configuration before connecting the form. Removing the route and its dependency rolls back this change without migrating data.
