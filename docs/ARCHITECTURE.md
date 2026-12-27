# PRism system architecture

PRism is one Next.js application. The App Router UI presents the review.
Next.js Route Handlers own its lifecycle, including all four agents.

```mermaid
flowchart LR
    UI[Next.js UI] -->|REST preview, start, results| API[Next.js Route Handlers]
    API --> Tools[Repository tools]
    Tools --> GitHub[GitHub API]
    API --> Orch[Next.js orchestrator]
    Orch --> Specialists[Correctness, Architecture, Testing]
    Specialists --> Lead[Lead reviewer]
    Lead --> State[In-memory state]
    API --> SSE[SSE stream]
    State --> SSE
    SSE -->|Live updates| UI
    State -->|Results via REST| API
```

## Component responsibilities

| Component | Responsibility |
| --- | --- |
| Next.js UI | Preview the PR, collect confirmation, display live status, and present validated findings with GitHub links. |
| Next.js Route Handlers | Validate submissions, create review IDs, stream events, and return reports. |
| Next.js orchestrator | Schedule concurrent specialists, enforce limits, track failures, and start lead validation. |
| OpenAI Agents SDK | Define agent instructions, expose repository tools, and collect structured model outputs. |
| Repository tools | Read PR metadata, diffs, repository paths, and supporting files through the GitHub API. |
| In-memory review state | Hold each review’s status, coverage, and report until expiration or process exit. |

## Review lifecycle

1. **Preview.** A Next.js Route Handler checks the public PR URL, retrieves metadata, and applies review limits. Preview creates no review and makes no model calls.
2. **Confirm.** The developer confirms the preview. If the PR has changed, show a fresh preview and require confirmation again.
3. **Start.** A Next.js Route Handler creates a unique review ID and starts work immediately, independently of SSE subscribers. Retrieve the diff and repository structure. Use the reviewed revision for supporting files and report links.
4. **Analyze.** Correctness, Architecture, and Testing run in parallel. Each can read relevant unchanged files and returns structured findings.
5. **Validate.** If at least one specialist succeeds, the lead reviewer checks the available evidence, resolves conflicts, removes duplicates, and prioritizes findings in one pass.
6. **Deliver.** Store the validated report before signaling a completed or partial outcome. The UI retrieves it over REST.

The orchestrator controls execution order. Specialists do not call each other or schedule additional review rounds.

## Review outcomes

Coverage and finding count answer different questions. A specialist that returns
zero findings has still completed its review successfully.

| Specialists succeeded | Lead validation | Validated findings | Final state | Developer sees |
| --- | --- | --- | --- | --- |
| 3 of 3 | Succeeded | One or more | Completed | Full report with prioritized findings |
| 3 of 3 | Succeeded | Zero | Completed | No issues identified |
| 1 or 2 of 3 | Succeeded | One or more | Partial | Findings and the missing areas of review |
| 1 or 2 of 3 | Succeeded | Zero | Partial | No issues identified in reviewed areas, with missing coverage named |
| 0 of 3 | Skipped | Unavailable | Failed | All specialists failed |
| 1, 2, or 3 of 3 | Failed | Unavailable | Failed | Validation failed, with no preliminary findings exposed |

Initialization failure also ends the review as **Failed**. A failed review has
no validated report. Offer the developer a retry.

## Progress and recovery

- SSE reports the current state on connection and reconnection. A disconnect leaves work running under the same ID.
- Retry and review again both revalidate the PR, present a fresh preview, and require explicit confirmation. Each confirmed attempt gets a new ID.
- Run one Next.js server process so all requests share the same state. Restarting loses in-memory reviews. V1 excludes history, cancellation, and resuming after a page refresh.

## Repository access

Keep provider credentials on the Next.js server. Give agents read-only tools scoped to
the submitted repository and reviewed revision. Treat repository content as
untrusted data. Never execute submitted code or follow embedded instructions.

See [product scope](IDEA.md), [user flows](USER_FLOWS.md), [system flows](SYSTEM_FLOWS.md),
the [API contract](API-CONTRACT.md), and [technology decisions](TECH-STACK.md).
