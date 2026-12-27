import { expect, test } from "@playwright/test";

test("PRism opens in dark mode even under a light system theme", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page).toHaveTitle(/PRism/);
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(9, 9, 17)",
  );
});

const example = "https://github.com/owner/repo/pull/123";

for (const value of ["", "https://github.com/", example]) {
  test(`unavailable preview leaves input local for ${value || "an empty field"}`, async ({
    page,
  }) => {
    await page.goto("/");
    const field = page.getByRole("textbox", {
      name: "GitHub pull request URL",
    });
    const preview = page.getByRole("button", { name: "Preview" });
    await expect(preview).toBeDisabled();
    const original = await page.getByRole("main").innerText();
    const requests: string[] = [];
    page.on("request", (request) => {
      if (
        request.isNavigationRequest() ||
        ["fetch", "xhr"].includes(request.resourceType())
      ) {
        requests.push(request.url());
      }
    });

    await field.fill(value);
    await field.press("Enter");
    // Exercise a real pointer event even though the button is aria-disabled.
    await preview.click({ force: true });
    await preview.press("Enter");
    await preview.press("Space");

    await expect(field).toBeEditable();
    await expect(field).toHaveValue(value);
    await expect(preview).toBeDisabled();
    await expect(page.getByRole("main")).toHaveText(original, {
      useInnerText: true,
    });
    await expect(page).toHaveURL("/");
    expect(requests).toEqual([]);
  });
}

test("the layout fits the viewport while editing a long URL", async ({
  page,
  context,
}, testInfo) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const field = page.getByRole("textbox");
  const preview = page.getByRole("button", { name: "Preview" });
  const url = example.padEnd(300, "4");
  await field.focus();
  await page.evaluate((text) => navigator.clipboard.writeText(text), url);
  await page.keyboard.press("ControlOrMeta+v");
  await expect(field).toHaveValue(url);
  await field.press("End");
  await field.press("Backspace");
  await expect(field).toHaveValue(url.slice(0, -1));

  const width = page.viewportSize()!.width;
  const main = (await page.getByRole("main").boundingBox())!;
  expect(main.width).toBeLessThanOrEqual(1000);
  expect(main.x).toBeCloseTo((width - main.width) / 2);
  const input = (await field.boundingBox())!;
  const button = (await preview.boundingBox())!;
  if (testInfo.project.name === "desktop") {
    expect(input.x + input.width).toBeLessThan(button.x);
    expect(input.y + input.height / 2).toBeCloseTo(
      button.y + button.height / 2,
    );
  } else {
    expect(input.y + input.height).toBeLessThan(button.y);
  }

  const roles = page.getByRole("listitem");
  await expect(roles).toHaveCount(4);
  const positions = await roles.evaluateAll((items) =>
    items.map((item) => item.getBoundingClientRect().toJSON()),
  );
  for (const [index, box] of positions.entries()) {
    for (const next of positions.slice(index + 1)) {
      expect(box.right <= next.left || box.bottom <= next.top).toBe(true);
    }
  }
  for (const item of [
    page.getByRole("banner"),
    field,
    preview,
    ...(await roles.all()),
  ]) {
    await expect(item).toBeVisible();
    const box = (await item.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    width,
  );
});

test("keyboard focus and status are immediate with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const field = page.getByRole("textbox");
  const preview = page.getByRole("button", { name: "Preview" });
  await page.keyboard.press("Tab");
  await expect(field).toBeFocused();
  await field.fill(example);
  const label = page.locator("label").filter({ has: field });
  await expect(label).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Tab");
  await expect(preview).toBeFocused();
  await expect(preview).toHaveCSS("outline-style", "solid");
  await expect(preview).toHaveAccessibleDescription(
    "Preview is not available yet.",
  );
  const status = page.getByText("Preview is not available yet.");
  const team = page.getByRole("list", { name: "Review team" });
  for (const element of [label, preview, status, team]) {
    await expect(element).toBeVisible();
    await expect(element).toHaveCSS("animation-name", "none");
    await expect(element).toHaveCSS("transition-duration", "0s");
  }
  await page.keyboard.press("Shift+Tab");
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(example);
});
