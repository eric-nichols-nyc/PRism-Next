# PRism user flows

These flows cover the [V1 scope](IDEA.md). See [system flows](SYSTEM_FLOWS.md)
for service interactions and [design direction](DESIGN.md) for the selected layouts.

## 1. Overview

PRism consists of five primary user flows.

| Flow | Description                       |
| ---- | --------------------------------- |
| A    | Submit and preview a pull request  |
| B    | Monitor an active review           |
| C    | Explore review results             |
| D    | Handle errors and retry            |
| E    | Start another review               |

---

## 2. User flow diagram

```mermaid
flowchart TD
    A[Enter public GitHub PR URL] --> B{Accessible and within limits?}
    B -->|No| C[Explain error and retain URL]
    C --> A
    B -->|Yes| D[Preview current PR]
    D -->|Edit| A
    D -->|Confirm| E{Revision still current?}
    E -->|No| B
    E -->|Yes| F[Start review and monitor activity]
    F --> G{Outcome?}
    G -->|Failed| H[Explain failure]
    H -->|Retry and revalidate| B
    G -->|Completed| I[Show full report]
    G -->|Partial| J[Show report and missing coverage]
    I --> K[Explore findings or view empty result]
    J --> K
    K -->|Review again| B
    K -->|New review| A
```

---

## 3. User flows

### Flow A — Submit a pull request

**Goal**

Allow developers to preview and confirm a pull request before initiating a review.

#### Steps

1. Developer enters a public GitHub PR URL.
2. PRism validates the URL.
3. PRism retrieves pull request metadata from GitHub.
4. PRism verifies accessibility and configurable review limits.
5. PRism displays a pull request preview.
6. The developer explicitly confirms the preview to start the review.

#### Pull request preview

- Repository name
- PR number and title
- Author
- Description
- Source and target branches
- Number of changed files
- Lines added and removed

#### Expected behavior

- No AI API calls occur before developer confirmation.
- Editing the URL requires a new preview.
- If the PR changed before confirmation, PRism refreshes the preview and asks for confirmation again.
- Invalid submissions display actionable errors.
- Pull requests exceeding configured limits cannot be reviewed.

---

### Flow B — Monitor an active review

**Goal**

Provide visibility into the progress of the multi-agent review.

#### Steps

1. The developer confirms the current preview.
2. PRism starts work immediately, even if the progress stream has yet to connect.
3. PRism retrieves the necessary repository context.
4. Specialist agents begin reviewing simultaneously.
5. Agent statuses update in real time.
6. The lead reviewer validates results if at least one specialist succeeded.
7. PRism displays the validated report or explains why the review failed.

#### Agent states

| State        | Description                    |
| ------------ | ------------------------------ |
| ⚪ Queued    | Waiting to begin               |
| 🔵 Reviewing | Actively analyzing code        |
| 🟢 Completed | Analysis successfully finished |
| 🔴 Failed    | Analysis unsuccessful          |

#### Example activity feed

| Elapsed time | Activity                              |
| ------------ | ------------------------------------- |
| 00:01        | Repository context retrieved          |
| 00:03        | Specialist agents started             |
| 00:08        | Correctness agent completed           |
| 00:12        | Architecture agent completed          |
| 00:15        | Testing agent completed               |
| 00:16        | Lead reviewer validating findings     |
| 00:22        | Review completed                      |

#### Expected behavior

- Developers can monitor overall review progress.
- The [connected layout](DESIGN.md#active-review) shows three specialists feeding one lead reviewer. Each status updates in real time.
- Meaningful activity updates are displayed.
- Preliminary findings remain hidden until validation is complete.
- Developers are informed when an agent fails.
- Completed and partial reviews open the results view. Failed reviews offer recovery.

---

### Flow C — Explore review results

**Goal**

Help developers understand, prioritize, and act on validated findings.

#### Steps

1. Developer receives a consolidated review summary.
2. Findings are displayed in order of severity.
3. Developer expands individual findings.
4. Developer reviews explanations and recommendations.
5. Developer optionally navigates to the affected code on GitHub.

#### Review summary

- Pull request information
- Overall review outcome
- Total number of validated findings
- Findings grouped by severity
- Most significant concerns
- Review duration
- Review coverage and agent completion status

#### Individual findings

Each finding includes the following information.

- Severity
- Issue title
- Issue description
- Potential impact
- File path
- Line number
- Recommended solution
- Direct link to the affected code on GitHub

#### Severity levels

| Level       | Description                                      |
| ----------- | ------------------------------------------------ |
| 🔴 Critical | Severe issue requiring immediate attention       |
| 🟠 High     | Significant issue that should be addressed       |
| 🟡 Medium   | Meaningful improvement worth considering         |
| 🔵 Low      | Minor issue or improvement                       |

#### Expected behavior

- Findings are prioritized by severity.
- Duplicate findings are consolidated.
- Individual findings can be expanded and collapsed.
- GitHub links open the affected code at the reviewed revision in a new tab.
- A completed review with zero findings says that no issues were identified.
- A partial review names missing coverage even when no findings remain. In that case, limit the empty result to the areas reviewed.
- V1 provides written recommendations. Copyable code suggestions are deferred.
- PRism never modifies the repository.

---

### Flow D — Handle errors and retry

**Goal**

Provide clear explanations and recovery options when something goes wrong.

#### Error scenarios

| Scenario                     | Expected behavior                                   |
| ---------------------------- | --------------------------------------------------- |
| Invalid URL                  | Explain the required URL format                     |
| Pull request not found       | Ask the developer to verify the URL                 |
| Private repository           | Explain public repository requirements              |
| Review limits exceeded       | Display applicable restrictions                     |
| GitHub API failure           | Explain the failure and offer retry                 |
| GitHub rate limit exceeded   | Explain when another request can be made            |
| Temporary connection loss    | Automatically attempt reconnection                  |
| Individual agent failure     | Continue with available agents and indicate gaps    |
| Lead reviewer failure        | Explain that validation could not be completed      |
| All specialists fail         | Explain the failure and offer retry                  |
| Review timeout               | Explain the timeout and offer retry                 |
| Restart or expired review    | Explain that a new review is required               |

#### Expected behavior

- Errors are presented in clear, actionable language.
- Developers retain their submitted URL when possible.
- After a temporary disconnect, PRism reconnects to the same review ID without starting another run.
- Failed reviews are clearly distinguished from successful reviews with no findings.
- Partial reviews are clearly distinguished from complete reviews.
- Selecting Retry revalidates the PR and displays a fresh preview. Only explicit confirmation starts another review with a new ID.

---

### Flow E — Start another review

**Goal**

Allow developers to initiate another review without restarting the application.

#### Steps

1. The developer reaches the results view.
2. Developer selects a new review or reruns the current pull request.
3. PRism returns to the submission view.
4. Developer enters or confirms a pull request URL.
5. PRism revalidates the PR and shows a fresh preview with the latest metadata.
6. Developer confirms and starts a new review.

#### Expected behavior

- Developers can submit a different pull request.
- Developers can rerun the current pull request.
- Rerunning a review retrieves the latest repository changes.
- Previous review state is cleared when a new review begins.
- Each new review receives a unique review ID.

---

## 4. Review lifecycle

The submission states belong to the Next.js UI. Each confirmed attempt begins a
separate Next.js server review. Reconnecting leaves the server lifecycle unchanged.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Validating
    Validating --> Preview: Valid public PR within limits
    Validating --> Idle: Invalid or inaccessible PR or limit exceeded
    Preview --> Idle: Change URL
    Preview --> Validating: Revision changed
    Preview --> Initializing: Confirm current preview
    Initializing --> Reviewing
    Initializing --> Failed: Initialization error
    Reviewing --> Consolidating: At least one specialist succeeded
    Reviewing --> Failed: All specialists failed
    Consolidating --> Completed: Lead and three specialists succeeded
    Consolidating --> Partial: Lead and one or two specialists succeeded
    Consolidating --> Failed: Lead validation failed
    Completed --> Idle: New review
    Partial --> Idle: New review
    Completed --> Validating: Review again
    Partial --> Validating: Review again
    Failed --> Validating: Retry
    Failed --> Idle: New submission
```

See the [review outcome matrix](ARCHITECTURE.md#review-outcomes) for the
distinction between zero findings, incomplete coverage, and failure.
