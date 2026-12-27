"use client";

import { useEffect, useId, useRef, useState, type SubmitEvent } from "react";
import {
  previewErrorSchema,
  previewSuccessSchema,
  type Preview,
  type PreviewError,
} from "../lib/schemas/preview-response";
import PullRequestPreview from "./pull-request-preview";

type PreviewState =
  | { status: "idle" | "loading" }
  | { status: "failure"; message: string; invalidUrl?: boolean }
  | { status: "success"; preview: Preview };

const retryMessage = "Couldn’t load the preview. Please try again.";
const exampleUrl = "https://github.com/owner/repo/pull/123";

function failureMessage(error: PreviewError) {
  switch (error.code) {
    case "invalid_pr_url":
      return `Enter a GitHub pull request URL like ${exampleUrl}.`;
    case "pr_unavailable":
      return "Check that the pull request URL is current and both repositories are public.";
    case "pr_too_large": {
      const { changedFiles, changedLines } = error.limits;
      const counts = [];
      if (changedFiles) {
        counts.push(
          `${changedFiles.actual} changed files (maximum ${changedFiles.maximum})`,
        );
      }
      if (changedLines) {
        counts.push(
          `${changedLines.actual} changed lines (maximum ${changedLines.maximum})`,
        );
      }
      return `Choose a smaller pull request. This one has ${counts.join(" and ")}.`;
    }
    case "github_rate_limited": {
      const seconds = error.retryAfterSeconds;
      const when =
        seconds === undefined
          ? "later"
          : `in ${seconds} ${seconds === 1 ? "second" : "seconds"}`;
      return `GitHub’s request limit was reached. Try again ${when}.`;
    }
    case "github_timeout":
      return "GitHub took too long to respond. Please try again.";
    case "github_unavailable":
      return "GitHub couldn’t complete the lookup. Please try again later.";
    case "invalid_github_response":
      return "Couldn’t verify the pull request data from GitHub. Please try again.";
    case "preview_unavailable":
      return "Preview is temporarily unavailable. Please try again later.";
    default:
      return retryMessage;
  }
}

export default function PullRequestInput() {
  const statusId = useId();
  const [state, setState] = useState<PreviewState>({ status: "idle" });
  const activeRequest = useRef<AbortController | null>(null);

  function invalidateRequest() {
    const request = activeRequest.current;
    activeRequest.current = null;
    request?.abort();
  }

  useEffect(() => invalidateRequest, []);

  function handleEdit() {
    invalidateRequest();
    if (state.status !== "idle") setState({ status: "idle" });
  }

  async function submitPreview(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeRequest.current) return;

    const url = new FormData(event.currentTarget).get("url");
    const request = new AbortController();
    activeRequest.current = request;
    setState({ status: "loading" });

    let result: PreviewState;
    try {
      const response = await fetch("/api/previews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
        signal: request.signal,
      });
      const body: unknown = await response.json();
      if (response.ok) {
        const preview = previewSuccessSchema.parse(body);
        result = { status: "success", preview };
      } else {
        const { error } = previewErrorSchema.parse(body);
        result = {
          status: "failure",
          message: failureMessage(error),
          invalidUrl: error.code === "invalid_pr_url",
        };
      }
    } catch {
      result = { status: "failure", message: retryMessage };
    }

    if (activeRequest.current !== request) return;
    activeRequest.current = null;
    setState(result);
  }

  const preview = state.status === "success" ? state.preview : null;

  return (
    <form noValidate onSubmit={submitPreview} className="mt-10 sm:mt-12">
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
            name="url"
            onChange={handleEdit}
            spellCheck={false}
            autoComplete="off"
            placeholder={exampleUrl}
            aria-invalid={state.status === "failure" && state.invalidUrl}
            aria-describedby={state.status === "failure" ? statusId : undefined}
            className="h-full min-w-0 flex-1 font-mono text-base outline-none placeholder:text-[clamp(0.625rem,3.1vw,1rem)] placeholder:text-[#a19db5]"
          />
        </label>
        <button
          type="submit"
          aria-disabled={state.status === "loading"}
          className="h-12 cursor-pointer rounded-xl bg-accent px-10 font-semibold text-background hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus aria-disabled:cursor-wait aria-disabled:bg-accent/70 md:h-15 md:text-lg"
        >
          Preview
        </button>
      </div>
      <p
        id={statusId}
        role="status"
        className="mt-4 min-h-5 text-sm wrap-anywhere text-muted"
      >
        {state.status === "loading" && "Loading preview…"}
        {preview && `Preview loaded for ${preview.repository} #${preview.number}.`}
        {state.status === "failure" && state.message}
      </p>
      {preview && <PullRequestPreview preview={preview} />}
    </form>
  );
}
