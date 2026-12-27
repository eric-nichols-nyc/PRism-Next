// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Home from "./page";

afterEach(cleanup);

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

test("the URL stays editable when tabbing to the unavailable preview and back", async () => {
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
  expect(preview).toHaveAttribute("aria-disabled", "true");
  expect(preview).toHaveAccessibleDescription("Preview is not available yet.");
  await user.tab({ shift: true });
  expect(field).toHaveFocus();
  expect(field).toHaveAccessibleName("GitHub pull request URL");
  expect(field).toHaveValue(url);
});
