import { afterEach, expect, test, vi } from "vitest";
import { lookupPullRequest } from "./lookup-pull-request";

vi.mock("server-only", () => ({}));

const ref = { owner: "Atlas", repository: "web", number: 142 };
const baseSha = "a".repeat(40);
const headSha = "b".repeat(40);
const repo = { full_name: "Atlas/web", private: false, visibility: "public" };

const githubPR = {
  number: 142,
  title: "Add search",
  user: { login: "sam", id: 12 },
  body: "Search **all** pages.",
  base: { ref: "main", sha: baseSha, repo },
  head: { ref: "search", sha: headSha, repo },
  changed_files: 3,
  additions: 20,
  deletions: 4,
  unrelated_field: "Only GitHub needs this",
};

const preview = {
  repository: "Atlas/web",
  number: 142,
  title: "Add search",
  author: "sam",
  description: "Search **all** pages.",
  base: { branch: "main", sha: baseSha },
  head: { branch: "search", sha: headSha },
  changedFiles: 3,
  additions: 20,
  deletions: 4,
};

function stubGitHub(...responses: Response[]) {
  const fetchMock = vi.fn<typeof fetch>(() => {
    throw new Error("Unexpected GitHub request");
  });
  for (const response of responses) fetchMock.mockResolvedValueOnce(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test("makes one fresh anonymous GET for the requested PR", async () => {
  const fetchMock = stubGitHub(Response.json(githubPR));
  await lookupPullRequest(ref);

  expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
    "https://api.github.com/repos/Atlas/web/pulls/142",
    {
      method: "GET",
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "PRism",
        "X-GitHub-Api-Version": "2026-03-10",
      },
      credentials: "omit",
      cache: "no-store",
      redirect: "manual",
      signal: expect.any(AbortSignal),
    },
  );
});

test("declines a redirect without requesting its destination", async () => {
  const redirect = Response.redirect("https://example.org/moved", 301);
  const fetchMock = stubGitHub(redirect);
  expect(await lookupPullRequest(ref)).toEqual({
    ok: false,
    code: "pr_unavailable",
  });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("returns only preview fields and preserves GitHub's repository spelling", async () => {
  stubGitHub(Response.json(githubPR));
  const result = await lookupPullRequest({
    ...ref,
    owner: "atlas",
    repository: "WEB",
  });
  expect(result).toStrictEqual({ ok: true, preview });
});

test("accepts a public fork and keeps distinct SHAs for matching branch names", async () => {
  const fork = { ...repo, full_name: "sam/web" };
  const head = { ...githubPR.head, repo: fork, ref: "main" };
  stubGitHub(Response.json({ ...githubPR, head }));
  expect(await lookupPullRequest(ref)).toStrictEqual({
    ok: true,
    preview: { ...preview, head: { branch: "main", sha: headSha } },
  });
});

test("preserves a null author and description", async () => {
  stubGitHub(Response.json({ ...githubPR, user: null, body: null }));
  expect(await lookupPullRequest(ref)).toStrictEqual({
    ok: true,
    preview: { ...preview, author: null, description: null },
  });
});

test.each(["base", "head"] as const)("refreshes a moved %s", async (side) => {
  const sha = "c".repeat(40);
  const updated = {
    ...githubPR,
    [side]: { ...githubPR[side], sha },
    changed_files: 5,
    additions: 28,
    deletions: 7,
  };
  const fetchMock = stubGitHub(Response.json(githubPR), Response.json(updated));
  expect(await lookupPullRequest(ref)).toStrictEqual({ ok: true, preview });
  expect(await lookupPullRequest(ref)).toStrictEqual({
    ok: true,
    preview: {
      ...preview,
      [side]: { ...preview[side], sha },
      changedFiles: 5,
      additions: 28,
      deletions: 7,
    },
  });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

async function expectLookupError(response: Response, code: string) {
  const fetchMock = stubGitHub(response);
  expect(await lookupPullRequest(ref)).toStrictEqual({ ok: false, code });
  expect(fetchMock).toHaveBeenCalledTimes(1);
}

test.each([401, 403, 404])("hides access details for HTTP %i", async (status) => {
  const response = Response.json({ message: "Sensitive detail" }, { status });
  await expectLookupError(response, "pr_unavailable");
});

const privateRepo = { ...repo, private: true };
const internalRepo = { ...repo, visibility: "internal" };

test.each([
  ["private target", { base: { ...githubPR.base, repo: privateRepo } }],
  ["private source", { head: { ...githubPR.head, repo: privateRepo } }],
  ["internal source", { head: { ...githubPR.head, repo: internalRepo } }],
  ["deleted source", { head: { ...githubPR.head, repo: null } }],
])("hides metadata for a PR with a %s", async (_, fields) => {
  const response = Response.json({ ...githubPR, ...fields });
  await expectLookupError(response, "pr_unavailable");
});

const wrongTarget = { ...repo, full_name: "Atlas/other" };
const missingVisibility = { full_name: "Atlas/web" };
const invalidVisibility = { private: "false" };

test.each([
  ["wrong number", { number: 143 }],
  ["wrong target", { base: { ...githubPR.base, repo: wrongTarget } }],
  ["missing title", { title: undefined }],
  ["missing base visibility", { base: { ...githubPR.base, repo: missingVisibility } }],
  ["missing head visibility", { head: { ...githubPR.head, repo: {} } }],
  ["non-boolean visibility", { head: { ...githubPR.head, repo: invalidVisibility } }],
  ["empty branch", { head: { ...githubPR.head, ref: "" } }],
  ["short SHA", { base: { ...githubPR.base, sha: "abc123" } }],
  ["non-hex SHA", { head: { ...githubPR.head, sha: "g".repeat(40) } }],
  ["negative file count", { changed_files: -1 }],
  ["fractional additions", { additions: 1.5 }],
  ["unsafe deletions", { deletions: Number.MAX_SAFE_INTEGER + 1 }],
  ["unsafe combined line count", { additions: Number.MAX_SAFE_INTEGER, deletions: 2 }],
])("rejects invalid GitHub metadata: %s", async (_, fields) => {
  const response = Response.json({ ...githubPR, ...fields });
  await expectLookupError(response, "invalid_github_response");
});

test("rejects malformed JSON without exposing the body or parser error", async () => {
  const response = new Response('{"title":"Sensitive detail"');
  await expectLookupError(response, "invalid_github_response");
});

test("treats a 403 with quota remaining and no throttle evidence as denied", async () => {
  const response = Response.json(
    { message: "Access denied" },
    { status: 403, headers: { "X-RateLimit-Remaining": "42" } },
  );
  await expectLookupError(response, "pr_unavailable");
});

test("recognizes a secondary limit even when the primary quota has room", async () => {
  const response = Response.json(
    { message: "You have exceeded a secondary rate limit." },
    { status: 403, headers: { "X-RateLimit-Remaining": "42" } },
  );
  await expectLookupError(response, "github_rate_limited");
});

test("keeps a 403 without a readable message or rate headers private", async () => {
  await expectLookupError(new Response("Forbidden", { status: 403 }), "pr_unavailable");
});

const exhausted = { "X-RateLimit-Remaining": "0" };
const reset = { ...exhausted, "X-RateLimit-Reset": "1800000010" };

test.each([
  [403, exhausted, undefined],
  [403, reset, 10],
  [403, { "Retry-After": "7" }, 7],
  [403, { ...reset, "Retry-After": "2.5" }, 10],
  [429, { ...reset, "Retry-After": "4" }, 4],
  [429, { "Retry-After": "0" }, 0],
  [429, {}, undefined],
  [429, { "Retry-After": "-5" }, undefined],
  [429, { "Retry-After": "10 seconds" }, undefined],
  [429, { "Retry-After": "9007199254740992" }, undefined],
  [429, { ...reset, "X-RateLimit-Remaining": "42" }, undefined],
  [429, { ...exhausted, "X-RateLimit-Reset": "bad" }, undefined],
  [429, { ...exhausted, "X-RateLimit-Reset": "1800000000" }, undefined],
] as const)("handles HTTP %i with headers %j", async (status, headers, delay) => {
  vi.useFakeTimers();
  vi.setSystemTime(1_800_000_000_250); // 9.75 seconds before the fixture reset.
  const fetchMock = stubGitHub(new Response(null, { status, headers }));
  const result = await lookupPullRequest(ref);
  expect(result).toStrictEqual({
    ok: false,
    code: "github_rate_limited",
    ...(delay === undefined ? {} : { retryAfterSeconds: delay }),
  });
  expect(vi.getTimerCount()).toBe(0);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("does not treat a 503 with Retry-After as a quota error or retry it", async () => {
  const response = new Response("internal error", {
    status: 503,
    headers: { "Retry-After": "30" },
  });
  await expectLookupError(response, "github_unavailable");
});

test("hides network errors and releases the deadline without retrying", async () => {
  vi.useFakeTimers();
  const fetchMock = stubGitHub().mockRejectedValueOnce(
    new TypeError("connection lost"),
  );
  expect(await lookupPullRequest(ref)).toStrictEqual({
    ok: false,
    code: "github_unavailable",
  });
  expect(vi.getTimerCount()).toBe(0);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("distinguishes an interrupted body transfer from malformed JSON", async () => {
  const body = new ReadableStream({
    start(stream) {
      stream.error(new TypeError("connection lost"));
    },
  });
  await expectLookupError(new Response(body), "github_unavailable");
});

test.each(["headers", "body"])("aborts stalled %s at the original deadline", async (stage) => {
  vi.useFakeTimers();
  const fetchMock = stubGitHub().mockImplementationOnce(async (_, options) => {
    const signal = options?.signal;
    if (!signal) throw new Error("Expected a deadline signal");
    if (stage === "headers") {
      return new Promise<Response>((_, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason));
      });
    }

    // Headers arrive after nine seconds. Aborting closes an incomplete JSON body.
    await new Promise((resolve) => setTimeout(resolve, 9_000));
    const body = new ReadableStream({
      start(stream) {
        stream.enqueue(new TextEncoder().encode('{"number":'));
        signal.addEventListener("abort", () => stream.close());
      },
    });
    return new Response(body);
  });

  const lookup = lookupPullRequest(ref);
  const signal = fetchMock.mock.calls[0][1]?.signal;
  await vi.advanceTimersByTimeAsync(9_999);
  expect(signal?.aborted).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  expect(signal?.aborted).toBe(true);
  expect(await lookup).toStrictEqual({ ok: false, code: "github_timeout" });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
});
