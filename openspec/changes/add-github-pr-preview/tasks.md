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

- [ ] 3.1 Read the [two server settings](design.md#make-limits-explicit) and document their defaults in the README. Test absent, custom and invalid settings, including HTTP 500 with no outbound lookup for invalid configuration.
- [ ] 3.2 Enforce both inclusive limits. Test 49/50/51 files and 1,999/2,000/2,001 combined lines independently, both limits exceeded together, and custom limits. Check exact actual and maximum values for each violation.
- [ ] 3.3 Connect `app/api/previews/route.ts` to validation, lookup and limits. Exercise the exported POST with real Request objects and simulated GitHub responses. Assert each scenario's status, JSON shape, no-store policy, retry headers and safe messages. Verify malformed JSON and unsupported media types make zero outbound requests.
- [ ] 3.4 Across success, rejection and repeat attempts, assert the complete outbound call list contains only the expected metadata reads. Include instructions in a fixture description and verify they stay inert. Check that no review ID, session creation, model call or repository write occurs.
- [ ] 3.5 Update [the API guide](../../../docs/API-CONTRACT.md) to identify the implemented endpoint, leaving later routes proposed. Include a request, success and failure examples and a reproducible focused Vitest command. Run it and verify the invalid URL and invalid upstream data cases make zero and one GitHub calls respectively.

## 4. Verify change 02

- [ ] 4.1 Run `pnpm run lint`, `pnpm test`, `pnpm run build` and `pnpm run test:e2e` without provider credentials. Verify the build exposes `/api/previews` and both existing browser projects still show the unavailable action with no submission.
- [ ] 4.2 Compare the results with every [preview scenario](specs/github-pr-preview/spec.md). Record the checks and mark only change 02 newly complete in the [roadmap](../../../docs/ROADMAP.md#1-preview), linking this record. Keep milestone 1 open for change 03 and verify `openspec validate --all --strict` passes.
