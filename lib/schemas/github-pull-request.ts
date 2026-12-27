import { z } from "zod";

const repository = z.object({
  private: z.boolean(),
  visibility: z.enum(["public", "private", "internal"]).optional(),
});

const revision = z.object({
  ref: z.string().min(1),
  sha: z.string().regex(/^[0-9a-f]{40}$/i),
});

const count = z.int().nonnegative();

export const githubPullRequestSchema = z.object({
  number: z.int().positive(),
  title: z.string().min(1),
  user: z.object({ login: z.string().min(1) }).nullable(),
  body: z.string().nullable(),
  base: revision.extend({
    repo: repository.extend({ full_name: z.string().min(1) }),
  }),
  head: revision.extend({ repo: repository.nullable() }),
  changed_files: count,
  additions: count,
  deletions: count,
}).refine(({ additions, deletions }) => Number.isSafeInteger(additions + deletions));
