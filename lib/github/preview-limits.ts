import "server-only";
import { z } from "zod";

const positiveInteger = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.int().positive());

const settings = z.object({
  PRISM_MAX_CHANGED_FILES: positiveInteger.default(50),
  PRISM_MAX_CHANGED_LINES: positiveInteger.default(2_000),
});

export function readPreviewLimits() {
  const result = settings.safeParse(process.env);
  if (!result.success) {
    for (const issue of result.error.issues) {
      const setting = String(issue.path[0]);
      console.error(`PRism expected a positive integer for ${setting}.`);
    }
    return null;
  }

  return {
    changedFiles: result.data.PRISM_MAX_CHANGED_FILES,
    changedLines: result.data.PRISM_MAX_CHANGED_LINES,
  };
}

type PreviewLimits = NonNullable<ReturnType<typeof readPreviewLimits>>;
type ChangeCounts = { changedFiles: number; additions: number; deletions: number };
type LimitViolation = { actual: number; maximum: number };

function describeLimit(maximum: number, unit: "file" | "line") {
  const count = maximum.toLocaleString("en-US");
  return `${count} changed ${unit}${maximum === 1 ? "" : "s"}`;
}

export function checkPreviewSize(preview: ChangeCounts, maximums: PreviewLimits) {
  const changedLines = preview.additions + preview.deletions;
  const limits: {
    changedFiles?: LimitViolation;
    changedLines?: LimitViolation;
  } = {};
  const guidance: string[] = [];

  if (preview.changedFiles > maximums.changedFiles) {
    const maximum = maximums.changedFiles;
    limits.changedFiles = { actual: preview.changedFiles, maximum };
    guidance.push(describeLimit(maximum, "file"));
  }

  if (changedLines > maximums.changedLines) {
    const maximum = maximums.changedLines;
    limits.changedLines = { actual: changedLines, maximum };
    guidance.push(describeLimit(maximum, "line"));
  }

  if (!limits.changedFiles && !limits.changedLines) return null;

  return {
    code: "pr_too_large" as const,
    message: `Choose a smaller pull request with at most ${guidance.join(" and ")}.`,
    limits,
  };
}
