import { expect, test } from "vitest";
import { previewErrorSchema, previewSuccessSchema } from "./preview-response";

const preview = {
  repository: "Atlas/web",
  number: 142,
  title: "Add search",
  author: null,
  description: "",
  base: { branch: "main", sha: "a".repeat(40) },
  head: { branch: "search", sha: "b".repeat(40) },
  changedFiles: 0,
  additions: 0,
  deletions: 0,
};

test("preserves zero counts, a missing author and an empty description", () => {
  expect(previewSuccessSchema.parse(preview)).toStrictEqual(preview);
});

test.each([
  { repository: "web" },
  { number: 0 },
  { title: "" },
  { author: 123 },
  { description: false },
  { base: { branch: "main" } },
  { head: { branch: "search", sha: "abc1234" } },
  { changedFiles: -1 },
  { additions: 1.5 },
  { deletions: "0" },
  { additions: Number.MAX_SAFE_INTEGER, deletions: 1 },
  { error: { code: "github_timeout", message: "Try again." } },
])("rejects invalid preview fields %j", (fields) => {
  expect(previewSuccessSchema.safeParse({ ...preview, ...fields }).success).toBe(false);
});

const tooLarge = { code: "pr_too_large", message: "Choose a smaller PR." };
const rateLimited = { code: "github_rate_limited", message: "Try later." };

test.each([
  { code: "unknown", message: "Try again." },
  { code: "invalid_pr_url" },
  { code: "github_timeout", message: "" },
  { code: "pr_unavailable", message: "Check URL.", retryAfterSeconds: 1 },
  tooLarge,
  { ...tooLarge, limits: {} },
  { ...tooLarge, limits: { changedFiles: { actual: 11 } } },
  { ...tooLarge, limits: { changedLines: { actual: 500, maximum: 500 } } },
  { ...tooLarge, limits: { changedFiles: { actual: 1, maximum: 0 } } },
  { ...rateLimited, retryAfterSeconds: -1 },
  { ...rateLimited, retryAfterSeconds: 1.5 },
  { ...rateLimited, retryAfterSeconds: "12" },
])("rejects malformed preview error %j", (error) => {
  expect(previewErrorSchema.safeParse({ error }).success).toBe(false);
});
