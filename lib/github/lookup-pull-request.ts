import "server-only";
import { githubPullRequestSchema } from "../schemas/github-pull-request";
import type { PullRequestRef } from "../schemas/preview-request";
import { classifyGitHubLimit } from "./rate-limit";

const unavailable = { ok: false, code: "pr_unavailable" } as const;
const invalidResponse = { ok: false, code: "invalid_github_response" } as const;
const githubUnavailable = { ok: false, code: "github_unavailable" } as const;
const timeout = { ok: false, code: "github_timeout" } as const;

export async function lookupPullRequest(ref: PullRequestRef) {
  const { owner, repository, number } = ref;
  const url = `https://api.github.com/repos/${owner}/${repository}/pulls/${number}`;
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 10_000);
  let response: Response | undefined;
  let data: unknown;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "PRism",
        "X-GitHub-Api-Version": "2026-03-10",
      },
      credentials: "omit",
      cache: "no-store",
      redirect: "manual",
      signal: controller.signal,
    });

    const { status } = response;
    if (status !== 200) {
      const limit = await classifyGitHubLimit(response);
      if (controller.signal.aborted) return timeout;
      if (limit) return limit;
      if ([301, 302, 303, 307, 308, 401, 403, 404].includes(status)) {
        return unavailable;
      }
      return githubUnavailable;
    }

    data = await response.json();
  } catch (error) {
    if (controller.signal.aborted) return timeout;
    return error instanceof SyntaxError ? invalidResponse : githubUnavailable;
  } finally {
    clearTimeout(deadline);
    // Release unread error bodies when the status and headers were sufficient.
    if (response?.body && !response.bodyUsed) controller.abort();
  }

  const result = githubPullRequestSchema.safeParse(data);
  if (!result.success) return invalidResponse;

  const pr = result.data;
  const target = pr.base.repo;
  const source = pr.head.repo;
  if (
    !source ||
    target.private ||
    source.private ||
    (target.visibility && target.visibility !== "public") ||
    (source.visibility && source.visibility !== "public")
  ) {
    return unavailable;
  }

  const expectedRepository = `${owner}/${repository}`;
  if (
    pr.number !== number ||
    target.full_name.toLowerCase() !== expectedRepository.toLowerCase()
  ) {
    return invalidResponse;
  }

  return {
    ok: true as const,
    preview: {
      repository: target.full_name,
      number: pr.number,
      title: pr.title,
      author: pr.user?.login ?? null,
      description: pr.body,
      base: { branch: pr.base.ref, sha: pr.base.sha },
      head: { branch: pr.head.ref, sha: pr.head.sha },
      changedFiles: pr.changed_files,
      additions: pr.additions,
      deletions: pr.deletions,
    },
  };
}
