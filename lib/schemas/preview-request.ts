import { z } from "zod";

export const previewRequestSchema = z.strictObject({
  url: z.string(),
});

const githubUrl = /^https:\/\/github\.com(\/[^?#]*)/i;
const pullRequestPath = /^\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)\/pull\/([1-9]\d*)\/?$/;

export function parsePullRequestUrl(url: string) {
  // Inspect the original path before URL normalization can hide ports or dot segments.
  const path = githubUrl.exec(url.trim())?.[1];
  if (!path) return null;

  const match = pullRequestPath.exec(path);
  if (!match) return null;

  const [, owner, repository, digits] = match;
  if (repository === "." || repository === "..") return null;

  const number = Number(digits);
  if (!Number.isSafeInteger(number)) return null;

  return { owner, repository, number };
}

export type PullRequestRef = NonNullable<ReturnType<typeof parsePullRequestUrl>>;
