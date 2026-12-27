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
