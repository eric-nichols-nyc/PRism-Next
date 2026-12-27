import { z } from "zod";

const count = z.int().nonnegative();
const revision = z.strictObject({
  branch: z.string().min(1),
  sha: z.string().regex(/^[0-9a-f]{40}$/i),
});

export const previewSuccessSchema = z
  .strictObject({
    repository: z.string().regex(/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/),
    number: z.int().positive(),
    title: z.string().min(1),
    author: z.string().min(1).nullable(),
    description: z.string().nullable(),
    base: revision,
    head: revision,
    changedFiles: count,
    additions: count,
    deletions: count,
  })
  .refine(({ additions, deletions }) => Number.isSafeInteger(additions + deletions));

const exceededLimit = z
  .strictObject({ actual: count, maximum: z.int().positive() })
  .refine(({ actual, maximum }) => actual > maximum);

const limits = z
  .strictObject({
    changedFiles: exceededLimit.optional(),
    changedLines: exceededLimit.optional(),
  })
  .refine(({ changedFiles, changedLines }) => Boolean(changedFiles || changedLines));

const message = z.string().min(1);

export const previewErrorSchema = z.strictObject({
  error: z.discriminatedUnion("code", [
    z.strictObject({
      code: z.enum([
        "invalid_request",
        "unsupported_media_type",
        "invalid_pr_url",
        "pr_unavailable",
        "preview_unavailable",
        "invalid_github_response",
        "github_unavailable",
        "github_timeout",
      ]),
      message,
    }),
    z.strictObject({ code: z.literal("pr_too_large"), message, limits }),
    z.strictObject({
      code: z.literal("github_rate_limited"),
      message,
      retryAfterSeconds: count.optional(),
    }),
  ]),
});

export type Preview = z.infer<typeof previewSuccessSchema>;
export type PreviewError = z.infer<typeof previewErrorSchema>["error"];
