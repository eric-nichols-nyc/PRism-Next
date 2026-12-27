# PRism technology stack

The [README](../README.md) describes the working scaffold. The table below
distinguishes selected V1 technologies from options still under consideration.
See [product scope](IDEA.md) for exclusions and [architecture](ARCHITECTURE.md)
for the review lifecycle.

## Selected technologies

| Area | Choice |
| --- | --- |
| Application | Next.js App Router, TypeScript |
| UI | Next.js pages and layouts in `app/`, Tailwind CSS |
| Server | Next.js Route Handlers on Node.js 24 |
| Runtime validation | Zod schemas with inferred TypeScript types |
| Integration | GitHub REST API, read-only access to public PRs |
| Agents | OpenAI Agents SDK for TypeScript with server-side orchestration |
| UI communication | REST for requests and reports, Server-Sent Events (SSE) for progress |
| Hosting and state | One long-lived Node.js process running Next.js with an in-memory review store |
| Package management | pnpm |
| Linting | ESLint with `eslint-config-next` |
| Tests | Vitest, React Testing Library, and Playwright with simulated GitHub and model responses |

The [package manifest](../package.json) lists installed dependencies and scripts.
The starter includes Next.js, React, TypeScript, Tailwind CSS, and ESLint.
Add testing tools, Zod, and the Agents SDK with the changes that first use them.

## Next.js UI

Next.js keeps local view state and uses relative `/api` URLs. The developer previews
a PR and confirms the current revision before a review starts. The UI follows
progress through SSE and retrieves validated reports over REST. See the
[API contract](API-CONTRACT.md) and [design direction](DESIGN.md).

Tailwind CSS is installed. shadcn/ui and an icon library such as Lucide remain
candidates for the interface. Decide which libraries to use in the relevant UI change.

## V1 hosting

Run the production build with `pnpm start` on a host that keeps **one Node.js
server process** running between requests. Use one replica with no cluster
workers. This lets the start, progress, and report handlers share an in-memory
store with the review runner. A second process would have its own review IDs,
reports, and admission counters.

The server starts the runner once on confirmation. The runner continues after
the start response returns, even if the browser never connects to SSE. Closing
a stream releases that subscription. A reconnect reads the current snapshot
for the same ID. Store the validated report before sending a terminal success
event so an immediate report request succeeds.

This keeps V1 free of a database and job queue. A restart or deployment loses
in-flight work and stored reports. An unavailable ID requires a fresh preview
and confirmation. Revisit shared state and durable execution before adding
replicas or moving to request-scoped functions.

Verify the process lifetime on the chosen host in [change 04](ROADMAP.md#2-execution-and-progress).
In change 07, verify that any proxy forwards SSE updates as they arrive and
that reconnecting during a long review leaves the runner count unchanged.

## Next.js server and agent orchestration

Route Handlers in `app/api/` translate between HTTP and server-only modules.
Keep GitHub reads in `lib/github/`, agent definitions and tools in `lib/agents/`,
and session state and orchestration in `lib/reviews/`. Keep provider credentials
on the server. Validate incoming JSON, GitHub responses, tool arguments, and
structured agent outputs with Zod schemas in `lib/schemas/`. Infer TypeScript
types from those schemas so runtime checks and application types agree.

Record the base and head commit SHAs at preview and recheck both at confirmation.
Use that fixed comparison for the diff and the reviewed commit for supporting
files and links. Treat all repository content as untrusted data.

Start Correctness, Architecture, and Testing concurrently. Use
`Promise.allSettled()` to collect each outcome. Give each specialist a deadline
and propagate an `AbortSignal` to model and tool calls. A timeout stops that
specialist while the others continue. Enforce a separate overall deadline and
token budget across the run, including lead validation.

After all three settle, invoke the lead once if any specialist succeeds,
even with zero findings. If all fail, validation fails, or the run exhausts
its budget before validation finishes, mark the review failed and publish no report.
See the [outcome matrix](ARCHITECTURE.md#review-outcomes) and
[system flows](SYSTEM_FLOWS.md).

## Learning experiments

The selected stack gives us a starting point for V1. Try alternative Next.js
HTTP clients, agent instructions, or orchestration strategies in small, isolated
experiments. A disposable comparison can proceed without an OpenSpec proposal.
If the results justify a product or dependency change, capture that decision
in the relevant OpenSpec change before adopting it.

Choose one question and hold the input constant. For example, use the same
sample diff to compare a single reviewer with the specialist team. Inspect
which tools each agent called and what evidence supported each finding.
Compare review quality alongside latency and cost.

Keep live experiments opt-in and separate from the application and routine tests.
Use a small public or synthetic example and set a request or token budget
before calling a model. Keep credentials on the Next.js server and repository
access read-only. Never execute submitted code. In the application, starting a
review still requires a PR preview and explicit confirmation.

## Testing and evaluation

Use Vitest for server logic and Route Handlers, React Testing Library with
Vitest for interactive components, and Playwright for browser flows. Simulate
GitHub and model responses. Use controlled clocks for expiration and deadlines.
Exercise reconnection and report retrieval against a production build as well
as isolated tests. CI tooling remains open.

Evaluate models separately against sample PRs with known issues and clean PRs.
Track missed issues, false positives, latency, and cost.

## Decisions for the relevant OpenSpec changes

- **Ingestion** — GitHub authentication for public reads, PR size thresholds, generated files, and unavailable diff content.
- **Analysis** — Model selection, file and token budgets, timeouts, and internal agent retry policy.
- **Review sessions** — Expiration and handling of duplicate start requests.
- **Public access** — Anonymous rate limits, concurrency limits, and spend caps.
- **Hosting** — Choose a provider that supports the [V1 process model](#v1-hosting) in change 04. Set heartbeat and proxy idle timeouts in change 07.
