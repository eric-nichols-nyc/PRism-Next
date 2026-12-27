// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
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
    expect(fetch).toHaveBeenCalledTimes(1);
  },
);
