// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Home from "./page";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("introduces the specialists before the lead without starting a review", () => {
  render(<Home />);
  const header = screen.getByRole("banner");
  expect(header).toHaveTextContent("PRism");
  expect(header).toHaveTextContent("Public repositories only");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Review a pull request",
  );
  const team = screen.getByRole("list", { name: "Review team" });
  expect(
    within(team)
      .getAllByRole("listitem")
      .map((item) => item.textContent),
  ).toEqual(["Correctness", "Architecture", "Testing", "Lead Reviewer"]);
  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  expect(screen.queryByText(/reviewing|in progress/i)).not.toBeInTheDocument();
});

test("pasting a URL and tabbing between controls sends no request", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const user = userEvent.setup();
  render(<Home />);
  const field = screen.getByRole("textbox", {
    name: "GitHub pull request URL",
  });
  const preview = screen.getByRole("button", { name: "Preview" });
  const url = "https://github.com/owner/repo/pull/123";

  await user.tab();
  expect(field).toHaveFocus();
  await user.paste(url);
  await user.tab();
  expect(preview).toHaveFocus();
  expect(preview).not.toHaveAttribute("aria-disabled", "true");
  await user.tab({ shift: true });
  expect(field).toHaveFocus();
  expect(field).toHaveAccessibleName("GitHub pull request URL");
  expect(field).toHaveValue(url);
  expect(fetch).not.toHaveBeenCalled();
});

test.each([
  ["field Enter", "{Enter}"],
  ["click", null],
  ["button Enter", "{Tab}{Enter}"],
  ["button Space", "{Tab}[Space]"],
])(
  "%s submits one JSON preview and keeps the URL editable on failure",
  async (_, keys) => {
    const pending = Promise.withResolvers<Response>();
    const fetch = vi.fn().mockReturnValue(pending.promise);
    vi.stubGlobal("fetch", fetch);
    const user = userEvent.setup();
    render(<Home />);
    const field = screen.getByRole("textbox", { name: "GitHub pull request URL" });
    const preview = screen.getByRole("button", { name: "Preview" });
    const url = "https://github.com/owner/repo/pull/123";

    await user.type(field, url);
    expect(fetch).not.toHaveBeenCalled();
    if (keys) await user.keyboard(keys);
    else await user.click(preview);

    expect(fetch).toHaveBeenCalledWith(
      "/api/previews",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      }),
    );
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Loading preview");
    expect(preview).toHaveAttribute("aria-disabled", "true");
    await user.click(preview);
    await user.keyboard("{Enter}[Space]");
    await user.click(field);
    await user.keyboard("{Enter}");
    expect(fetch).toHaveBeenCalledTimes(1);

    pending.resolve(
      Response.json(
        { error: { code: "github_unavailable", message: "Internal details" } },
        { status: 502 },
      ),
    );
    await waitFor(() => expect(status).toHaveTextContent(/try again/i));
    expect(status).not.toHaveTextContent("Internal details");
    expect(field).toHaveValue(url);
    expect(preview).not.toHaveAttribute("aria-disabled", "true");
    await user.type(field, "4");
    expect(status).toBeEmptyDOMElement();
    expect(fetch).toHaveBeenCalledTimes(1);
  },
);

const url = "https://github.com/Atlas/web/pull/142";
const original = {
  repository: "Atlas/web",
  number: 142,
  title: "Add search",
  author: "sam",
  description: "Search all pages",
  base: { branch: "main", sha: "a".repeat(40) },
  head: { branch: "search", sha: "b".repeat(40) },
  changedFiles: 6,
  additions: 128,
  deletions: 42,
};
const updated = {
  ...original,
  base: { branch: "main", sha: "c".repeat(40) },
  head: { branch: "search", sha: "d".repeat(40) },
  changedFiles: 8,
  additions: 150,
  deletions: 50,
};

async function startPreview() {
  // Ignore abort so the old request can still settle in either order.
  const first = Promise.withResolvers<Response>();
  const second = Promise.withResolvers<Response>();
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise);
  vi.stubGlobal("fetch", fetch);
  const user = userEvent.setup();
  render(<Home />);
  const field = screen.getByRole("textbox");
  const preview = screen.getByRole("button", { name: "Preview" });
  const status = screen.getByRole("status");
  await user.click(field);
  await user.paste(url);
  await user.keyboard("{Enter}");
  expect(status).toHaveTextContent("Loading preview");
  return { user, field, preview, status, fetch, first, second };
}

test("the read-only card identifies the PR and its change counts", async () => {
  const { first, status } = await startPreview();
  await act(async () => first.resolve(Response.json(original)));

  const card = within(screen.getByRole("region", { name: "Pull request preview" }));
  expect(card.getByText("Atlas/web")).toHaveTextContent("Atlas/web #142");
  expect(card.getByRole("heading", { name: "Add search" })).toBeVisible();
  expect(card.getByText("@sam")).toBeVisible();
  expect(card.getByText("Search all pages")).toBeVisible();
  expect(status).not.toHaveTextContent(original.description);
  expect(card.getByText("6 files")).toBeVisible();
  expect(card.getByText("+128")).toBeVisible();
  expect(card.getByText("−42")).toBeVisible();
  expect(screen.queryByRole("button", { name: /start review/i })).toBeNull();
  expect(screen.queryByRole("link", { name: /start review/i })).toBeNull();
});

test.each([null, "", "  \n "])(
  "the card shows zero counts and fallbacks for a missing author and description %j",
  async (description) => {
    const { first } = await startPreview();
    const preview = {
      ...original,
      author: null,
      description,
      changedFiles: 0,
      additions: 0,
      deletions: 0,
    };
    await act(async () => first.resolve(Response.json(preview)));
    expect(screen.getByText("Author unavailable")).toBeVisible();
    expect(screen.getByText("No description provided.")).toBeVisible();
    expect(screen.getByText("0 files")).toBeVisible();
    expect(screen.getByText("+0")).toBeVisible();
    expect(screen.getByText("−0")).toBeVisible();
  },
);

test("restoring the URL leaves the form idle until a fresh submission", async () => {
  const { user, field, preview, status, fetch, first, second } = await startPreview();
  await user.keyboard("3");
  expect(fetch.mock.calls[0][1]?.signal?.aborted).toBe(true);
  expect(status).toBeEmptyDOMElement();
  expect(preview).toHaveAttribute("aria-disabled", "false");
  await user.keyboard("{Backspace}");
  expect(field).toHaveValue(url);
  await act(async () => first.resolve(Response.json(original)));
  expect(status).toBeEmptyDOMElement();
  expect(fetch).toHaveBeenCalledTimes(1);

  await user.keyboard("{Enter}");
  expect(fetch.mock.calls[1][1]?.body).toBe(JSON.stringify({ url }));
  await act(async () => second.resolve(Response.json(updated)));
  expect(status).toHaveTextContent("Atlas/web #142");
  expect(screen.getByText("ddddddd")).toBeVisible();
  expect(screen.getByText("ccccccc")).toBeVisible();
  expect(screen.getByText("8 files")).toBeVisible();
  expect(screen.getByText("+150")).toBeVisible();
  expect(screen.getByText("−50")).toBeVisible();
  expect(screen.queryByText(/aaaaaaa|bbbbbbb/)).not.toBeInTheDocument();

  await user.keyboard("{Backspace}");
  expect(status).toBeEmptyDOMElement();
  expect(screen.queryByText(/ccccccc|ddddddd/)).not.toBeInTheDocument();
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("a late response body cannot replace a newer failure", async () => {
  const { user, status, first, second } = await startPreview();
  const body = Promise.withResolvers<typeof original>();
  const response = Response.json(original);
  const readBody = vi.spyOn(response, "json").mockReturnValue(body.promise);
  await act(async () => first.resolve(response));
  expect(readBody).toHaveBeenCalledOnce();

  await user.keyboard("{Backspace}3{Enter}");
  await act(async () => second.resolve(new Response(null, { status: 502 })));
  expect(status).toHaveTextContent(/try again/i);
  await act(async () => body.resolve(original));
  expect(status).toHaveTextContent(/try again/i);
  expect(screen.queryByText("bbbbbbb")).not.toBeInTheDocument();
});

for (const { number, edit } of [
  { number: 143, edit: "{Backspace}3" },
  { number: 142, edit: "3{Backspace}" },
]) {
  test.each([
    ["success", "pending"],
    ["HTTP error", "pending"],
    ["network error", "pending"],
    ["success", "complete"],
    ["HTTP error", "complete"],
    ["network error", "complete"],
  ])(
    `a late %s cannot disturb a %s submission for #${number}`,
    async (outcome, timing) => {
      const { user, field, preview, status, fetch, first, second } =
        await startPreview();
      await user.keyboard(`${edit}{Enter}`);
      expect(fetch).toHaveBeenCalledTimes(2);

      const finishReplacement = () =>
        act(async () => second.resolve(Response.json({ ...updated, number })));
      if (timing === "complete") await finishReplacement();

      await act(async () => {
        if (outcome === "success") {
          first.resolve(Response.json(original));
        } else if (outcome === "HTTP error") {
          first.resolve(new Response(null, { status: 502 }));
        } else {
          first.reject(new TypeError("Connection lost"));
        }
      });
      expect(field).toHaveValue(`https://github.com/Atlas/web/pull/${number}`);
      if (timing === "pending") {
        expect(status).toHaveTextContent("Loading preview");
        expect(preview).toHaveAttribute("aria-disabled", "true");
        await user.keyboard("{Enter}");
        expect(fetch).toHaveBeenCalledTimes(2);
        await finishReplacement();
      }
      expect(status).toHaveTextContent(`Atlas/web #${number}`);
      expect(screen.getByText("ddddddd")).toBeVisible();
      expect(preview).toHaveAttribute("aria-disabled", "false");
    },
  );
}
