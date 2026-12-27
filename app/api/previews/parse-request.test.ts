import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { parsePreviewRequest } from "./parse-request";

vi.mock("server-only", () => ({}));

const url = "https://github.com/Atlas/web/pull/142";
const validBody = JSON.stringify({ url });

function post(body: string, contentType: string | null = "application/json") {
  return new Request("http://localhost/api/previews", {
    method: "POST",
    headers: contentType === null ? {} : { "Content-Type": contentType },
    // A string body would automatically add text/plain when the header is absent.
    body: new TextEncoder().encode(body),
  });
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  vi.stubEnv("PRISM_MAX_CHANGED_FILES", undefined);
  vi.stubEnv("PRISM_MAX_CHANGED_LINES", undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function expectInputError(
  request: Request,
  status: number,
  code: string,
  guidance: string,
) {
  const response = await parsePreviewRequest(request);
  expect(fetch).not.toHaveBeenCalled();
  if (!(response instanceof Response)) {
    throw new Error("Expected an HTTP error but received a parsed PR");
  }
  expect(response.status).toBe(status);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.json()).toEqual({
    error: { code, message: expect.stringContaining(guidance) },
  });
}

test("accepts JSON with a charset and uses defaults for absent settings", async () => {
  const request = post(validBody, "application/json; charset=utf-8");
  expect(await parsePreviewRequest(request)).toEqual({
    pullRequest: { owner: "Atlas", repository: "web", number: 142 },
    limits: { changedFiles: 50, changedLines: 2_000 },
  });
  expect(fetch).not.toHaveBeenCalled();
});

test.each([
  ["10", undefined, 10, 2_000],
  [undefined, "500", 50, 500],
  ["10", "500", 10, 500],
] as const)(
  "reads server limits of %s files and %s lines",
  async (files, lines, changedFiles, changedLines) => {
    vi.stubEnv("PRISM_MAX_CHANGED_FILES", files);
    vi.stubEnv("PRISM_MAX_CHANGED_LINES", lines);
    expect(await parsePreviewRequest(post(validBody))).toEqual({
      pullRequest: { owner: "Atlas", repository: "web", number: 142 },
      limits: { changedFiles, changedLines },
    });
  },
);

for (const setting of ["PRISM_MAX_CHANGED_FILES", "PRISM_MAX_CHANGED_LINES"]) {
  test.each(["", "0", "-1", "1.5", "10files", "1e3", "9007199254740992"])(
    `rejects invalid ${setting}=%j before contacting GitHub`,
    async (value) => {
      vi.stubEnv(setting, value);
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      const response = await parsePreviewRequest(post(validBody));
      expect(fetch).not.toHaveBeenCalled();
      expect(log).toHaveBeenCalledWith(expect.stringContaining(setting));
      if (!(response instanceof Response)) {
        throw new Error("Expected a configuration error");
      }
      expect(response.status).toBe(500);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      expect(await response.json()).toStrictEqual({
        error: {
          code: "preview_unavailable",
          message: "Preview is temporarily unavailable. Please try again later.",
        },
      });
    },
  );
}

test("rejects an invalid URL before checking server settings", async () => {
  vi.stubEnv("PRISM_MAX_CHANGED_LINES", "0");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  await expectInputError(
    post('{"url":"invalid"}'),
    400,
    "invalid_pr_url",
    "https://github.com/owner/repo/pull/123",
  );
  expect(log).not.toHaveBeenCalled();
});

test.each([null, "text/plain", "application/jsonp"])(
  "rejects unsupported Content-Type %s before parsing JSON",
  async (contentType) => {
    await expectInputError(
      post(validBody, contentType),
      415,
      "unsupported_media_type",
      "application/json",
    );
  },
);

test.each([
  "",
  '{"url":',
  "null",
  "[]",
  "{}",
  '{"url":123}',
  '{"url":null}',
  JSON.stringify({ url, token: "unexpected" }),
  JSON.stringify({ url, confirmation: true }),
])("returns invalid_request for body %s", async (body) => {
  await expectInputError(
    post(body),
    400,
    "invalid_request",
    '{"url":"https://github.com/owner/repo/pull/123"}',
  );
});

test.each([
  "",
  "hello",
  "http://github.com/Atlas/web/pull/142",
  "https://github.com.example.org/Atlas/web/pull/142",
  "https://user:pass@github.com/Atlas/web/pull/142",
  "https://github.com:443/Atlas/web/pull/142",
  "https://github.com:8080/Atlas/web/pull/142",
  "https://github.com/Atlas/web/issues/142",
  "https://github.com/Atlas/web/pull/142/files",
  "https://github.com/Atlas/./web/pull/142",
  "https://github.com/Atlas/other/../web/pull/142",
  "https://github.com/Atlas/../pull/142",
  "https://github.com/Atlas\\web/pull/142",
  "https://github.com/Atlas%2Fweb/pull/142",
  "https://github.com/Atlas/w%65b/pull/142",
  "https://github.com/Atlas/web/pull/",
  "https://github.com/Atlas/web/pull/0",
  "https://github.com/Atlas/web/pull/0142",
  "https://github.com/Atlas/web/pull/-1",
  "https://github.com/Atlas/web/pull/+1",
  "https://github.com/Atlas/web/pull/1.5",
  "https://github.com/Atlas/web/pull/9007199254740992",
])("returns invalid_pr_url for %s", async (url) => {
  await expectInputError(
    post(JSON.stringify({ url })),
    400,
    "invalid_pr_url",
    "https://github.com/owner/repo/pull/123",
  );
});
