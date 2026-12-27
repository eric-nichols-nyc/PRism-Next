# PRism system flows

See the [user flows](USER_FLOWS.md) for the developer experience and the
[API contract](API-CONTRACT.md) for shared terminology and proposed endpoints.

## Workflow A — Pull request ingestion

PRism retrieves and validates the information required to initiate a review.

```mermaid
flowchart TD
    A[Next.js UI] --> B[Next.js Route Handlers]
    B --> C{Valid public GitHub PR URL?}
    C -->|No| K[Return validation error]
    C -->|Yes| D[GitHub API]
    D --> E[Retrieve PR metadata]
    E --> F{Accessible?}
    F -->|No| G[Return access error]
    F -->|Yes| H{Within review limits?}
    H -->|No| I[Return restriction details]
    H -->|Yes| J[Return PR preview]

    classDef ui fill:#252344,stroke:#a78bfa,color:#fff
    classDef server fill:#421e28,stroke:#fb7185,color:#fff
    classDef external fill:#263346,stroke:#60a5fa,color:#fff
    classDef decision fill:#422f17,stroke:#fbbf24,color:#fff
    classDef success fill:#123b32,stroke:#34d399,color:#fff

    class A ui
    class B,E server
    class D external
    class C,F,H decision
    class J success
    class G,I,K server
```

### Responsibilities

- Parse the GitHub pull request URL.
- Validate repository and pull request accessibility.
- Retrieve pull request metadata.
- Validate configurable review limits.
- Return a preview of the current revision. Preview creates no review and invokes no model.
- Run these checks again on retry or rerun. Require explicit confirmation of the refreshed preview.

---

## Workflow B — Parallel agent execution

After explicit confirmation, a Next.js Route Handler checks that the preview is current. If the
revision has changed, repeat workflow A and request confirmation again.
Otherwise, the Next.js orchestrator starts the review without waiting
for an event subscriber. It runs the specialists using the OpenAI Agents SDK.

```mermaid
flowchart TD
    A[Current preview confirmed] --> B[Next.js creates review session]
    B --> C[Start orchestrator]
    C --> D[Retrieve diff and repository structure]
    D --> E[Correctness Agent]
    D --> F[Architecture Agent]
    D --> G[Testing Agent]
    E --> H[Collect specialist outcomes]
    F --> H
    G --> H
    H --> J{Any specialist succeeded?}
    J -->|Yes| I[Lead Reviewer]
    J -->|No| K[Review failed]

    classDef ui fill:#252344,stroke:#a78bfa,color:#fff
    classDef orchestrator fill:#421e28,stroke:#fb7185,color:#fff
    classDef agent fill:#263346,stroke:#60a5fa,color:#fff
    classDef reviewer fill:#123b32,stroke:#34d399,color:#fff
    classDef context fill:#422f17,stroke:#fbbf24,color:#fff

    class A ui
    class B,C,H,K orchestrator
    class D,J context
    class E,F,G agent
    class I reviewer
```

### Specialist responsibilities

| Agent        | Responsibility                                         |
| ------------ | ------------------------------------------------------ |
| Correctness  | Logic errors, edge cases, and unintended behavior       |
| Architecture | Maintainability, separation of concerns, and complexity |
| Testing      | Missing coverage, weak assertions, and untested cases  |

### Expected behavior

- Specialist agents execute independently and concurrently.
- Each agent receives the same initial pull request context.
- Agents can retrieve additional repository files as needed.
- Each agent operates within its defined specialty.
- Agents produce structured findings using a consistent schema.
- The orchestrator manages execution limits and failure handling.
- The orchestrator collects all three outcomes before validation. A successful specialist can return zero findings.

---

## Workflow C — Validation and consolidation

The lead reviewer evaluates the successful specialists’ outputs in one pass.
If validation fails, the review fails and no draft findings are published.
The diagram shows the successful validation path.

```mermaid
flowchart TD
    A[Specialist findings] --> B[Lead Reviewer]
    B --> C[Validate supporting evidence]
    C --> D[Remove duplicate findings]
    D --> E[Resolve conflicting findings]
    E --> F[Confirm, revise or dismiss findings]
    F --> G[Prioritize by severity]
    G --> H[Generate consolidated report]

    classDef input fill:#252344,stroke:#a78bfa,color:#fff
    classDef reviewer fill:#263346,stroke:#60a5fa,color:#fff
    classDef validation fill:#422f17,stroke:#fbbf24,color:#fff
    classDef output fill:#123b32,stroke:#34d399,color:#fff

    class A input
    class B reviewer
    class C,D,E,F,G validation
    class H output
```

### Responsibilities

- Evaluate findings against relevant code and repository context.
- Confirm that findings are supported by available evidence.
- Identify duplicate or overlapping findings.
- Resolve conflicting recommendations.
- Dismiss unsupported findings.
- Standardize severity levels.
- Generate actionable recommendations.
- Produce a consolidated review summary.

### Validation rules

- A finding must be supported by available code evidence.
- Each published finding references a specific code location at the reviewed revision.
- Agents must not invent missing repository context.
- Potential concerns should be distinguished from confirmed issues.
- A review may legitimately produce zero findings.
- Validation is limited to a single pass in V1.

---

## Workflow D — Real-time communication

The Next.js server owns execution. SSE subscribers observe it. The sequence below
shows a current preview and a Next.js UI that connects while the review is active.

```mermaid
sequenceDiagram
    participant UI as Next.js UI
    participant API as Next.js Route Handlers
    participant O as Orchestrator
    UI->>API: Submit PR URL for preview
    API-->>UI: Return preview and revision
    UI->>API: Explicitly confirm current preview
    API->>API: Verify revision and create review ID
    API->>O: Start work independently of subscribers
    API-->>UI: Return review ID
    UI->>API: Subscribe to SSE for this ID
    API-->>UI: Current state snapshot
    loop While connected and running
        O-->>API: Progress update
        API-->>UI: Stream status without draft findings
    end
    alt Lead validation succeeded
        O-->>API: Validated report and coverage
        API->>API: Store report
        API-->>UI: Signal completed or partial outcome
        UI->>API: Fetch report over REST
        API-->>UI: Return validated report
    else Review failed
        O-->>API: Failure
        API-->>UI: Signal failure and offer recovery
    end
```

On connection or reconnection, send the current state first. A late subscriber
can receive a terminal snapshot immediately. After a temporary disconnect,
reconnect using the same ID. A terminal state ends the stream. Retrieve the
stored report for **Completed** or **Partial**, and explain **Failed** without
showing preliminary findings. See the [outcome matrix](ARCHITECTURE.md#review-outcomes).

### Event vocabulary under consideration

The streaming change will settle event names and payloads. Examples include
`review.started`, `context.loaded`, `agent.queued`, `agent.started`,
`agent.completed`, `agent.failed`, `validation.started`, and
`validation.completed`. Terminal updates must distinguish all three outcomes.

## Application views

| View | What it presents |
| --- | --- |
| Submission | URL input, validation, preview, explicit confirmation, and errors |
| Review in progress | Initialization, connected specialist and lead statuses, consolidation, activity, reconnection, and failure recovery |
| Review results | Full or partial report, coverage, findings or a scoped empty result, and options to review again or start over |

See the [lifecycle diagram](USER_FLOWS.md#4-review-lifecycle) for transitions,
[product scope](IDEA.md) for exclusions, and [technology stack](TECH-STACK.md)
for decisions reserved for individual features.
