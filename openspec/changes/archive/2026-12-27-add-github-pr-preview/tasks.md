# Tasks

## 1. Validate the incoming request

- [x] 1.1 Add Zod as a runtime dependency and update the pnpm lockfile. Verify `pnpm install --frozen-lockfile` succeeds. Use Vitest's Node environment for server tests and confirm the existing jsdom tests still pass.
- [x] 1.2 Define the strict request schema and URL parser under `lib/schemas/`. Test canonical and copied links, host case, whitespace, trailing slash, query and fragment. Assert that the parser returns the expected owner, repository and positive PR number.
- [x] 1.3 Add negative cases for malformed bodies, extra fields, lookalike hosts, credentials, explicit ports, issue URLs, extra segments, dot segments, encoded paths and invalid numbers. Verify each rejected case maps to the [specified input error](specs/github-pr-preview/spec.md) without a network call.

## 2. Retrieve one public revision

- [x] 2.1 Add the server-only GitHub lookup under `lib/github/`. Stub fetch in tests and verify the exact GET URL, JSON headers, no forwarded credentials, no caching and no redirect following. A redirect fixture must produce only one call.
- [x] 2.2 Validate the GitHub response with Zod and map only the [documented fields](design.md#map-only-verified-metadata). Assert exact output for same-repository and public fork fixtures, null body and user, unrelated upstream fields and separate base-only and head-only changes on repeated reads.
- [x] 2.3 Test unavailable and invalid metadata separately. Verify missing, denied, private and deleted-source cases disclose no private data. Verify a mismatched PR, invalid SHA, missing visibility, invalid JSON or negative count yields `invalid_github_response`.
- [x] 2.4 Handle rate limits and transport failures. Test ordinary versus throttled 403, 429, retry header precedence, reset calculations and missing or malformed hints with a controlled clock. Simulate a network error, a 5xx and a stall before headers or during the body read. Verify the ten-second abort and zero automatic retries.

## 3. Apply server limits and expose the API

- [x] 3.1 Read the [two server settings](design.md#make-limits-explicit) and document their defaults in the README. Test absent, custom and invalid settings, including HTTP 500 with no outbound lookup for invalid configuration.
- [x] 3.2 Enforce both inclusive limits. Test 49/50/51 files and 1,999/2,000/2,001 combined lines independently, both limits exceeded together, and custom limits. Check exact actual and maximum values for each violation.
- [x] 3.3 Connect `app/api/previews/route.ts` to validation, lookup and limits. Exercise the exported POST with real Request objects and simulated GitHub responses. Assert each scenario's status, JSON shape, no-store policy, retry headers and safe messages. Verify malformed JSON and unsupported media types make zero outbound requests.
- [x] 3.4 Across success, rejection and repeat attempts, assert the complete outbound call list contains only the expected metadata reads. Include instructions in a fixture description and verify they stay inert. Check that no review ID, session creation, model call or repository write occurs.
- [x] 3.5 Update [the API guide](../../../../docs/API-CONTRACT.md) to identify the implemented endpoint, leaving later routes proposed. Include a request, success and failure examples and a reproducible focused Vitest command. Run it and verify the invalid URL and invalid upstream data cases make zero and one GitHub calls respectively.

## 4. Verify change 02

- [x] 4.1 Run `pnpm run lint`, `pnpm test`, `pnpm run build` and `pnpm run test:e2e` without provider credentials. Verify the build exposes `/api/previews` and both existing browser projects still show the unavailable action with no submission.
- [x] 4.2 Compare the results with every [preview scenario](specs/github-pr-preview/spec.md). Record the checks and mark only change 02 newly complete in the [roadmap](../../../../docs/ROADMAP.md#1-preview), linking this record. Keep milestone 1 open for change 03 and verify `openspec validate --all --strict` passes.

## Verification results

All 17 [preview scenarios](specs/github-pr-preview/spec.md) passed with simulated GitHub responses. On Node.js 24, `pnpm run lint`, `pnpm test` (155 tests), `pnpm run build` and `pnpm run test:e2e` (12 tests) passed without provider credentials. The build listed `/api/previews` as a dynamic route. Strict OpenSpec validation passed for the active change and the submission spec.

The [Route Handler tests](../../../../app/api/previews/route.test.ts) exercise `POST` with real request objects and a stubbed `fetch`. They check the JSON body, status, `Cache-Control: no-store` and outbound calls. The [focused command](../../../../docs/API-CONTRACT.md#reproduce-the-two-validation-failures) passed all four cases comparing invalid input with invalid GitHub data.

| Scenario | Observed result |
| --- | --- |
| A copied link identifies a single PR | Whitespace, a trailing slash, query and fragment still produced one GET to `/repos/Atlas/web/pulls/142`. |
| Invalid request body | Malformed JSON, a missing or non-string URL and extra fields returned 400 `invalid_request` with an example body and no lookup. |
| Unsupported request format | Missing or non-JSON content types returned 415 `unsupported_media_type` with JSON instructions and no lookup. |
| Unsupported or ambiguous URL | Invalid schemes, hosts, credentials, ports, paths and PR numbers returned 400 `invalid_pr_url` with an example URL and no lookup. |
| Public PR from a fork | The 200 response contained only the documented PR fields, both branches and full SHAs, and change counts. Null author and description stayed null. |
| A branch moves between previews | Moving either branch independently refreshed the SHA pair and counts on the second GET. |
| Missing or non-public resource | Missing, denied, private and deleted-source cases shared one 404 `pr_unavailable` response without private details. |
| Both limits reached | 50 files, 1,200 additions and 800 deletions returned 200. |
| One or both limits exceeded | 51 files, 2,001 changed lines or both returned 422 `pr_too_large` with the actual and maximum values for each violation and guidance to choose a smaller PR. |
| Server limits change | With limits of 10 files and 500 lines, equality passed. 11 files and 501 lines each failed independently. |
| Invalid server limits | Invalid settings returned 500 `preview_unavailable` with retry guidance, no configuration details and no lookup. |
| GitHub throttles requests | A throttled 403 or 429 returned 429 `github_rate_limited`. `Retry-After` and `error.retryAfterSeconds` matched in whole seconds or were both absent. |
| Untrustworthy metadata | Invalid JSON, missing fields, bad counts or SHAs and mismatched PR identities produced 502 `invalid_github_response` after one GET. |
| GitHub cannot complete the lookup | Network and 503 failures returned 502 `github_unavailable` with retry guidance and no upstream details. |
| GitHub stalls | Stalls before headers and during the body read hit the same ten-second deadline. The handler returned 504 `github_timeout` without retrying. |
| A provider redirect | The handler returned 404 `pr_unavailable` after one GET and never contacted the redirect target. |
| Preview has no execution side effects | Success, rejection and repeat attempts made at most one anonymous metadata GET per request. Description instructions stayed plain text. No review, review ID, model call or repository write resulted. |

At 1440 × 900 and 375 × 812, Chromium kept Preview unavailable. Pointer and keyboard attempts left the URL editable and sent no requests. Change 03 will connect the form to the API and verify milestone 1 in the browser.
