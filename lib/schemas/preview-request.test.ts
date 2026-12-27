import { expect, test } from "vitest";
import { parsePullRequestUrl, previewRequestSchema } from "./preview-request";

test.each([
  "https://github.com/Atlas/web/pull/142",
  "https://GitHub.COM/Atlas/web/pull/142",
  " \thttps://github.com/Atlas/web/pull/142\n",
  "https://github.com/Atlas/web/pull/142/",
  "https://github.com/Atlas/web/pull/142?view=1",
  "https://github.com/Atlas/web/pull/142#discussion",
  " https://github.com/Atlas/web/pull/142/?view=1#discussion ",
])("identifies the same PR from %s", (url) => {
  const body = previewRequestSchema.parse({ url });

  expect(parsePullRequestUrl(body.url)).toEqual({
    owner: "Atlas",
    repository: "web",
    number: 142,
  });
});

test("preserves owner and repository spelling and accepts PR number 1", () => {
  const url = "https://github.com/Example-Team/My_App.js/pull/1";

  expect(parsePullRequestUrl(url)).toEqual({
    owner: "Example-Team",
    repository: "My_App.js",
    number: 1,
  });
});
