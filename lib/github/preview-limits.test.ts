import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { checkPreviewSize, readPreviewLimits } from "./preview-limits";

vi.mock("server-only", () => ({}));

beforeEach(() => {
  vi.stubEnv("PRISM_MAX_CHANGED_FILES", undefined);
  vi.stubEnv("PRISM_MAX_CHANGED_LINES", undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function checkSize(changedFiles: number, additions: number, deletions: number) {
  const maximums = readPreviewLimits();
  if (!maximums) throw new Error("Expected valid preview settings");
  return checkPreviewSize({ changedFiles, additions, deletions }, maximums);
}

test.each([
  [49, 1_200, 800],
  [50, 1_200, 799],
  [50, 1_200, 800],
])("accepts %i files, %i additions and %i deletions", (files, added, deleted) => {
  expect(checkSize(files, added, deleted)).toBeNull();
});

test("reports only files at 51 files and 2,000 changed lines", () => {
  expect(checkSize(51, 1_200, 800)).toStrictEqual({
    code: "pr_too_large",
    message: "Choose a smaller pull request with at most 50 changed files.",
    limits: { changedFiles: { actual: 51, maximum: 50 } },
  });
});

test("reports only lines at 50 files and 2,001 changed lines", () => {
  expect(checkSize(50, 1_200, 801)).toStrictEqual({
    code: "pr_too_large",
    message: "Choose a smaller pull request with at most 2,000 changed lines.",
    limits: { changedLines: { actual: 2_001, maximum: 2_000 } },
  });
});

test("counts both sides of a rewrite even when the net change is zero", () => {
  expect(checkSize(1, 1_050, 1_050)?.limits).toStrictEqual({
    changedLines: { actual: 2_100, maximum: 2_000 },
  });
});

test("reports both violations in one error", () => {
  expect(checkSize(51, 1_200, 801)).toStrictEqual({
    code: "pr_too_large",
    message:
      "Choose a smaller pull request with at most 50 changed files and 2,000 changed lines.",
    limits: {
      changedFiles: { actual: 51, maximum: 50 },
      changedLines: { actual: 2_001, maximum: 2_000 },
    },
  });
});

test("applies custom file and line limits independently", () => {
  vi.stubEnv("PRISM_MAX_CHANGED_FILES", "10");
  vi.stubEnv("PRISM_MAX_CHANGED_LINES", "500");

  expect(checkSize(10, 300, 200)).toBeNull();
  expect(checkSize(11, 300, 200)?.limits).toStrictEqual({
    changedFiles: { actual: 11, maximum: 10 },
  });
  expect(checkSize(10, 300, 201)?.limits).toStrictEqual({
    changedLines: { actual: 501, maximum: 500 },
  });
});

test("uses the configured maximums in the correction", () => {
  vi.stubEnv("PRISM_MAX_CHANGED_FILES", "1");
  vi.stubEnv("PRISM_MAX_CHANGED_LINES", "1");
  expect(checkSize(2, 1, 1)?.message).toBe(
    "Choose a smaller pull request with at most 1 changed file and 1 changed line.",
  );
});
