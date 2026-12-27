export default function PullRequestInput() {
  return (
    <div className="mt-10 sm:mt-12">
      <div className="flex flex-col gap-3 md:flex-row md:gap-4">
        <label className="flex h-13 min-w-0 items-center rounded-xl border border-[#5c586f] bg-surface px-3 focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-focus md:h-15 md:flex-1 md:px-5">
          <span className="sr-only">GitHub pull request URL</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="size-5 shrink-0 md:size-7"
          >
            <path d="M12 0a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.23c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.09 1.85 1.25 1.85 1.25 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.53.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 0Z" />
          </svg>
          <span className="mx-2 h-5 border-l border-white/20 md:mx-4 md:h-6" />
          <input
            type="url"
            spellCheck={false}
            autoComplete="off"
            placeholder="https://github.com/owner/repo/pull/123"
            className="h-full min-w-0 flex-1 font-mono text-base outline-none placeholder:text-[clamp(0.625rem,3.1vw,1rem)] placeholder:text-[#a19db5]"
          />
        </label>
        <button
          type="button"
          aria-disabled="true"
          aria-describedby="preview-availability"
          className="h-12 cursor-not-allowed rounded-xl bg-accent/85 px-10 font-semibold text-background focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus md:h-15 md:text-lg"
        >
          Preview
        </button>
      </div>
      <p
        id="preview-availability"
        className="mt-4 flex items-center justify-center gap-2 text-sm text-muted"
      >
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        >
          <circle cx="8" cy="8" r="6.5" />
          <path d="M8 7.5v3.25M8 5.25v.1" />
        </svg>
        Preview is not available yet.
      </p>
    </div>
  );
}
