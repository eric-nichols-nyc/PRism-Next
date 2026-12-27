import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { parsePreviewRequest } from "./parse-request";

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
});

afterEach(() => {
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

test("accepts a JSON request with a charset and returns the PR identity", async () => {
  const request = post(validBody, "application/json; charset=utf-8");
  expect(await parsePreviewRequest(request)).toEqual({
    owner: "Atlas",
    repository: "web",
    number: 142,
  });
  expect(fetch).not.toHaveBeenCalled();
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
