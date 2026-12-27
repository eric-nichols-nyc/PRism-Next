# PRism product scope

PRism helps developers review public GitHub pull requests. Three specialists
examine the changes independently. A lead reviewer checks their findings before
the developer sees a consolidated report. The developer decides what to change.

## Submit and confirm a pull request

The developer submits a public GitHub PR URL. PRism checks accessibility and
review limits, then previews the PR and its change counts. The developer can edit
the URL or explicitly confirm the preview. Only confirmation starts a review.
If the PR changes, PRism asks the developer to confirm an updated preview.

## Review in parallel

Correctness, Architecture, and Testing examine the same revision in parallel.
Each specialist can read changed and supporting files to understand dependencies,
existing patterns, and potential impacts. They return structured findings to
the lead reviewer.

## Follow progress

The developer can follow each agent's status and key milestones in real time.
A temporary disconnection leaves the review running. Retrying a failed review
requires a fresh preview and explicit confirmation.

## Validate and prioritize findings

In one pass, the lead reviewer checks evidence, resolves conflicts, and
consolidates duplicates. The lead can confirm, revise, or dismiss findings.
The report summarizes the main concerns and identifies any missing specialist
coverage. Each validated finding explains the issue, its impact, the affected
code, and a recommended solution. Severity runs from critical to high, medium,
and low.

A full or partial review can yield zero findings. The [outcome matrix](ARCHITECTURE.md#review-outcomes)
explains how the report distinguishes those cases from failure.

## Outside V1

- Private repositories, user accounts, and authentication.
- Repository writes, GitHub comments, approvals, commits, or merges.
- Interactive diffs and copyable code suggestions. V1 provides written recommendations.
- Direct agent-to-agent communication and live, unvalidated findings.
- Persistent history, cancellation, and resuming after a refresh or browser close.

See the [user flows](USER_FLOWS.md) and [system flows](SYSTEM_FLOWS.md) for the
developer experience and Next.js server behavior.
