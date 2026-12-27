import type { Preview } from "../lib/schemas/preview-response";

function Revision({
  label,
  revision: { branch, sha },
}: {
  label: "Source" | "Target";
  revision: Preview["head"];
}) {
  return (
    <details className="group min-w-0">
      <summary className="flex cursor-pointer items-center gap-2 rounded-md pr-1 text-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus">
        <span className="shrink-0">{label}</span>
        <span className="flex min-w-0 items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/10 px-2 py-1 text-[13px] text-accent sm:text-sm">
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="size-4 shrink-0"
          >
            <circle cx="4" cy="3" r="2" />
            <circle cx="12" cy="3" r="2" />
            <circle cx="4" cy="13" r="2" />
            <path d="M4 5v6m8-6c0 5-8 1-8 6" />
          </svg>
          <code>{branch}</code>
        </span>
        <code className="shrink-0 group-hover:text-foreground">
          {sha.slice(0, 7)}
        </code>
        <span className="sr-only">Full commit SHA</span>
        <span
          aria-hidden="true"
          className="size-2 shrink-0 rotate-45 border-r border-b group-open:rotate-225"
        />
      </summary>
      <code className="mt-2 block text-xs select-all sm:text-sm">{sha}</code>
    </details>
  );
}

export default function PullRequestPreview({ preview }: { preview: Preview }) {
  return (
    <section
      aria-label="Pull request preview"
      className="mt-4 rounded-2xl border border-edge bg-surface p-4 text-left text-sm wrap-anywhere sm:px-7 sm:py-5"
    >
      <p className="font-medium sm:text-base">
        {preview.repository} <span className="text-muted">#{preview.number}</span>
      </p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
        {preview.title}
      </h2>
      <p className="mt-1.5 flex items-center gap-1.5 text-muted">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="size-4 shrink-0"
        >
          <circle cx="10" cy="10" r="9" />
          <circle cx="10" cy="7" r="3" />
          <path d="M4 17a6 6 0 0 1 12 0" />
        </svg>
        {preview.author ? (
          <span>
            by <span className="text-foreground">@{preview.author}</span>
          </span>
        ) : (
          "Author unavailable"
        )}
      </p>
      <div className="my-4 grid items-start gap-3 md:grid-cols-[1fr_auto_1fr] md:gap-5">
        <Revision label="Source" revision={preview.head} />
        <span aria-hidden="true" className="hidden text-xl text-muted md:block">
          →
        </span>
        <Revision label="Target" revision={preview.base} />
      </div>
      <p className="whitespace-pre-wrap sm:text-base">
        {preview.description?.trim()
          ? preview.description
          : "No description provided."}
      </p>
      <p className="mt-4 flex flex-wrap gap-x-5 border-t border-edge pt-3 font-medium text-muted tabular-nums">
        <span>
          {preview.changedFiles} {preview.changedFiles === 1 ? "file" : "files"}
        </span>
        <span className="text-green-300">
          +{preview.additions}<span className="sr-only"> additions</span>
        </span>
        <span className="text-red-400">
          −{preview.deletions}<span className="sr-only"> deletions</span>
        </span>
      </p>
    </section>
  );
}
