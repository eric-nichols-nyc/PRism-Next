# PRism MVP roadmap

A developer previews a public GitHub pull request, confirms the revision, follows
three specialists and a lead reviewer, and receives a validated, read-only report.

Trace a Next.js Route Handler while building the PR preview. Then prove that a
review can outlive the start request on [one Node.js server](TECH-STACK.md#v1-hosting)
before introducing agents. Simulate GitHub and model responses in routine tests
to reproduce failures, reconnection, and partial coverage.

## How to use this plan

Each of the 16 planned changes has a stable ID and its own acceptance checks.
**Needs** lists direct dependencies by ID. The five phases group related work.
Follow the [recommended work order](#recommended-work-order) to reach Next.js
server work and agents early, or reorder independent work as we learn.

The [product scope](IDEA.md), [user flows](USER_FLOWS.md), and [system flows](SYSTEM_FLOWS.md)
describe the intended experience. The [API guide](API-CONTRACT.md) describes shared
conventions. Next.js Route Handlers own implemented REST details. Set exact
routes, payloads, policy values, and tools in the relevant feature change.

## Vertical slices and end-to-end milestones

A vertical slice connects the parts of PRism a developer needs to accomplish
one goal. For example, 01 supplies the form, 02 retrieves PR data, and 03
connects them. Each change can pass its own checks. The preview milestone
remains open until [verification](#preview-verification) passes across all three changes.

Read the milestones in the suggested work order. Each row lists the changes
that contribute to the demonstration, building on earlier work. Milestone 2
is a Next.js server learning checkpoint. The other five exercise user flows through
the browser and API. Use simulated GitHub and model responses for repeatable checks.

| Milestone | Change IDs | What to demonstrate |
| --- | --- | --- |
| 1. [Preview a PR](#1-preview) | 01–03 + [verification](#preview-verification) | Submit a public PR URL and see the matching revision. Edit the URL and watch the preview clear. Verify that no review or model call started. |
| 2. [Trace one specialist](#4-review-engine) | 11–12 | Run one specialist on a sample diff. Follow a read-only tool call to a supporting file at the same revision and inspect the structured result. |
| 3. [Confirm and start](#2-execution-and-progress) | 04–05 | Delay the progress stream and double-click the confirmation button. Verify that exactly one review starts. A changed revision requires fresh confirmation. |
| 4. [Follow live progress](#2-execution-and-progress) | 06–08 | Follow a controlled run on the dashboard. Drop the stream, reconnect to the same review ID, and verify the report is readable through the API as soon as completion arrives. |
| 5. [Inspect a validated report](#3-results-and-recovery) | 06, 09, 11–15 | Follow one confirmed revision through the specialists and lead to the browser. Open a finding at the reviewed revision. Repeat with one specialist failing and check that the report names the gap. |
| 6. [Recover and retry](#3-results-and-recovery) | 09–10 | Simulate lead failure and verify that no draft appears. Choose Retry and check that the refreshed preview starts no work. Confirm it to start a new review with a new ID. |

Before [public access](#5-public-access), use **16** to verify that excess
requests start no work and that finished runs release capacity. Run the
[release checks](#release-checks) against the combined product.

## Recommended work order

Change 01 established Vitest and the `pnpm test` script. Change 02 used them
to verify the preview API. After 03 connects the form and API, use a
controlled runner in 04 to test the server lifecycle without model calls.
The browser confirmation milestone follows when 05 connects the button.

| Step | Change ID | Focus |
| --- | --- | --- |
| 1 | 01 | Build the submission screen with component and browser tests. |
| 2 | 02 | Trace a Next.js Route Handler through Zod validation and `fetch` to GitHub. |
| 3 | 03 | Connect the form and inspect how API responses and errors reach the browser. |
| 4 | 04 | Verify a single Node.js process keeps a review running after the start response returns. |
| 5 | 11 | Read diffs and supporting files at a fixed revision. Explore pagination and missing data. |
| 6 | 12 | Run one specialist, inspect its tool calls and structured output, then compare all three roles. |
| 7 | 13 | Run specialists concurrently on the Next.js server and isolate timeouts. |
| 8 | 06 | Test the six review outcomes and validate report payloads with Zod. |
| 9 | 14 | Check how the lead handles duplicate, conflicting, or unsupported findings. |
| 10 | 07 | Stream progress from Next.js with SSE. Verify the report is readable when completion arrives. |
| 11 | 05 | Connect confirmation to session creation and prevent duplicate starts. |
| 12 | 08 | Follow the same review through a browser disconnect and reconnection. |
| 13 | 15 | Trace one review ID through the integrated engine and API. |
| 14 | 09 | Present findings and explain missing coverage. |
| 15 | 10 | Test recovery and distinguish a retry from a reconnect. |
| 16 | 16 | Limit public usage and verify that runs release capacity. |

### Optional learning experiments

- **After 04**, use a small sample diff to compare a direct model call with a
  single reviewer agent. Validate each response with Zod and inspect a malformed result.
- **During 11–12**, give that reviewer one read-only tool. Compare a diff alone
  with the same diff plus a supporting file. What evidence changes the finding?
- **During 13–14**, compare sequential and concurrent reviews on the same input.
  Then check which issues the lead kept, corrected, or missed.

These exercises are optional and need no separate proposal. Follow the
[experiment guidance](TECH-STACK.md#learning-experiments). The acceptance
checks below still apply regardless of the order we choose.

## 1. Preview

**Milestone 1 is open.** Changes 01–03 are implemented. [Preview verification](#preview-verification) remains outstanding.

### 01 · `establish-ui-foundation`

**Complete** · [OpenSpec change and verification](../openspec/changes/archive/2026-12-27-establish-ui-foundation/tasks.md#verification-results)

**Needs** none. Build the responsive shell for the [submission view](DESIGN.md#visual-references).

- At desktop and mobile widths, the header, URL field, and primary action fit without horizontal scrolling. The dark theme, typography, and centered layout follow the design guide.
- Use Vitest and React Testing Library to verify keyboard access to the field and primary action. Add Playwright coverage at both widths via `pnpm run test:e2e`. With reduced motion enabled, status information remains readable without animation.

### 02 · `add-github-pr-preview`

**Complete** · [OpenSpec change and verification](../openspec/changes/archive/2026-12-27-add-github-pr-preview/tasks.md#verification-results)

**Needs** none. Validate a public PR and retrieve metadata through a Next.js Route Handler.

- Validate the request and GitHub response with Zod. Invalid input makes no outbound call. Malformed upstream data yields an actionable error and no preview.
- A simulated GitHub response produces the repository, PR number, title, author, description, branches, base and head commit SHAs, file count, additions, and deletions. Choose a server-side GitHub authentication strategy and verify that private PRs stay inaccessible.
- Invalid URLs, inaccessible PRs, GitHub failures, and rate limits produce actionable errors. Test both sides of each configured size limit and include retry timing when available.
- Every preview path creates zero reviews and makes zero model calls.

### 03 · `add-pr-submission-experience`

**Implementation complete** · [OpenSpec tasks 1.1–2.2](../openspec/changes/archive/2026-12-27-add-pr-submission-experience/tasks.md)

**Needs** 01, 02. Connect the URL form to preview.

- A valid submission shows loading followed by the matching preview. Editing the URL invalidates that preview. An earlier response arriving late cannot restore it.
- An invalid or oversized submission shows a correction the developer can make and keeps the URL editable. No preview action starts a review.

### Preview verification

**Needs** 01–03. [`verify-preview-milestone`](../openspec/changes/verify-preview-milestone/tasks.md)
is required to close milestone 1. Task 2.3 covers long PR details and error
messages, layout and accessibility on desktop and mobile.

Trace the browser request through the real preview API with simulated GitHub responses on desktop and mobile. Verify
success, clearing on edit, invalid input and invalid upstream data. Record
request counts and confirm that preview starts no review, calls no model and
writes nothing to GitHub.

## 2. Execution and progress

### 04 · `add-review-sessions`

**Needs** 02. Start a single in-memory attempt against a confirmed revision. Use a controlled runner for tests.

- Confirming a current preview returns a unique ID and starts the runner once with zero SSE subscribers. A repeated delivery of the same confirmation cannot launch a second run.
- Missing confirmation or a change to either the base or head SHA starts no work. A changed PR requires a refreshed preview.
- Choose a [single-process host](TECH-STACK.md#v1-hosting). Run the production build there with a controlled runner. Hold it until the start response returns, then let it advance without subscribers. Repeat the confirmation and verify the same session is returned and the runner started once.
- Initialization failure ends in **Failed**. Advance a controlled clock past expiration and separately restart the process. In each case, looking up the old ID returns unavailable and starts no work.

### 05 · `confirm-review-start`

**Needs** 03, 04. Connect the explicit start action to the session lifecycle.

- Only confirming the current preview starts a review. Rapid repeated clicks send one start request and the UI follows the returned ID.
- If the PR revision changes between preview and start, the UI shows updated metadata and waits for another confirmation. A rejected start leaves a recoverable error.

### 06 · `add-validated-review-reports`

**Needs** 04. Publish and retrieve results using simulated specialist outcomes and lead decisions.

- Test all six rows of the [outcome matrix](ARCHITECTURE.md#review-outcomes). Completed and partial reports include summary, duration, coverage, and severity-ordered findings. A partial report names missing specialists even with zero findings.
- Validate the report with Zod before publication. A malformed report fails the run and remains unavailable to the browser.
- Repeated reads return the same report and revision-specific GitHub links. Pending, failed, expired, and unknown reviews never return drafts or a successful empty report.

### 07 · `add-review-event-stream`

**Needs** 06. Stream review progress for an existing ID.

- First connection, reconnection, and late subscription each begin with the current state. Disconnecting and reconnecting leave the runner count at one. Two concurrent review IDs receive only their own updates.
- On the host chosen in 04, pause the runner between stages. Verify the first update arrives before the next stage begins, heartbeats keep a quiet stream open past any proxy idle timeout, and disconnecting releases the subscription.
- Events show stages and agent states without draft findings. On completed or partial notification, an immediate REST read succeeds. A failed run signals failure. All three terminal outcomes end the stream.

### 08 · `add-live-review-dashboard`

**Needs** 05, 07. Render the [connected specialist-to-lead layout](DESIGN.md#active-review).

- Scripted events update each specialist, the lead, elapsed time, and activity feed. The lead stays queued until the specialists finish. A failed specialist is visible while the others continue.
- A dropped stream shows reconnection and recovers on the same ID without another start request. A terminal snapshot stops reconnection. No draft finding appears.

## 3. Results and recovery

### 09 · `add-review-results-experience`

**Needs** 08. Present the validated report on completion or partial completion.

- The Next.js UI fetches the matching report. Summary counts match the displayed findings, ordered critical through low. Each finding expands and collapses. It shows the issue, impact, written recommendation, and file and line link that opens the reviewed code in a new tab.
- Fixtures distinguish a complete review with zero findings, a partial review with zero findings and named gaps, and a failed review. A report fetch error never appears as a clean review.

### 10 · `add-review-recovery-and-reruns`

**Needs** 09. Support Retry, Review again, and New review.

- For a failure, timeout, restart, or expired session, explain what happened and preserve the URL where available. Retry and Review again fetch a fresh preview. Neither starts work until explicit confirmation creates a new ID.
- New review accepts a different URL. Late messages from the previous attempt cannot change the new view.

**Milestone check.** In the browser, run from submission to results with simulated
GitHub and model responses. Repeat with one specialist failing, then with lead
validation failing. Disconnect during one run and verify that only an explicitly
confirmed retry increases the execution count.

## 4. Review engine

### 11 · `add-repository-context-tools`

**Needs** 02. Provide read-only access to a reviewed revision.

- With a fixed GitHub fixture, retrieve the PR diff for the confirmed base and head SHAs. Move both branches after confirmation and verify the diff stays unchanged and tree and file reads still use the confirmed head.
- Reject out-of-scope reads and enforce configured budgets. Exercise generated files and missing or truncated diffs under the ingestion policy. Missing evidence cannot be presented as inspected code.
- A fixture containing instructions to execute code or change repositories cannot trigger execution, writes, or access beyond the reviewed repository.

### 12 · `add-specialist-review-agents`

**Needs** 11. Define the three independent roles with the OpenAI Agents SDK for TypeScript.

- Run Correctness, Architecture, and Testing separately with simulated provider responses. Each receives its own specialty and the same initial context, can request supporting files, and returns structured internal findings.
- Validate tool arguments and specialist output with Zod. Invalid tool arguments trigger no GitHub read.
- A valid empty response counts as success. Malformed output and provider failures are distinguishable from zero findings. No specialist can invoke another agent or publish a report.

### 13 · `add-parallel-review-orchestration`

**Needs** 04, 12. Start the specialists concurrently and collect outcomes with `Promise.allSettled()`.

- In a controlled test, all three specialists start before any is released to finish. Changing completion order preserves role attribution and coverage.
- A specialist timeout or failure leaves successful outputs intact. While the run is within budget, invoke a simulated lead once after all three settle if any succeeded, including an empty success. If all fail, invoke it zero times and mark the run failed.
- Give each specialist its own deadline. Simulate a stalled provider or tool and verify it receives an abort signal, the other specialists finish, and late results cannot change coverage.
- Simulate a depleted token budget and an overall timeout. Verify the limits stop further work, including lead validation, and the session reaches a terminal outcome.

### 14 · `add-lead-review-validation`

**Needs** 06, 12. Validate specialist output in a single lead pass.

- Supply overlapping, conflicting, and unsupported findings against known code. With a scripted lead response, the report contains one entry per supported issue, resolves conflicting advice, omits unsupported claims, and orders retained findings by severity.
- A successful pass may dismiss every finding. A failed pass, including output rejected by the lead's Zod schema, produces **Failed** and publishes no specialist drafts, even if all three specialists succeeded.

### 15 · `connect-review-engine`

**Needs** 07, 13, 14. Connect confirmed sessions to the repository tools, specialists, and lead. Keep the browser contract stable.

- Run the actual orchestration with simulated external providers. One confirmed revision flows through context loading, parallel analysis, validation, SSE, and report retrieval under one ID. No provider credentials reach the Next.js UI.
- Repeat the six outcome cases through the integrated Next.js server. Verify missing coverage, lead invocation counts, report availability, and terminal events against the same expectations as **06** and **07**.

## 5. Public access

### 16 · `add-public-review-admission-controls`

**Needs** 04. Bound anonymous usage before opening the service to the public.

- Exercise anonymous rate, concurrency, and spend limits independently. Requests within capacity proceed. An excess start returns an actionable restriction without launching work or calling a model.
- Completion, failure, and timeout release capacity. A controlled clock verifies that requests can proceed again after the rate window. Reconnecting to a running review consumes no new review slot.

### Release checks

After **10**, **15**, and **16**, verify the combined product.

- Repeat the browser milestone against the integrated engine with simulated providers at desktop and mobile widths. Include reduced motion and a stale preview.
- Separately evaluate known-issue and clean public PRs with the selected model. Record misses, false positives, latency, and cost to inform the [remaining technology decisions](TECH-STACK.md#decisions-for-the-relevant-openspec-changes).
- Repeat the **04** and **07** hosting checks with the integrated engine on one Node.js process. Check cold start, timely SSE delivery during a long review, reconnection, immediate report retrieval, and fresh confirmation after a restart.

## Completing a change

For each item, automate the listed scenarios with simulated GitHub and model
responses. Use controlled clocks and fixtures where timing or failures matter.
Follow the [project checks](../AGENTS.md#local-checks), exercise affected UI flows
at both widths, and run `openspec validate --all --strict`. When the change is
complete, mark its entry complete and link the resulting OpenSpec record here.

Keep V1 read-only. Private repositories, authentication, persistent history,
refresh recovery, cancellation, interactive diffs, and copyable code suggestions
remain [outside scope](IDEA.md#outside-v1).
