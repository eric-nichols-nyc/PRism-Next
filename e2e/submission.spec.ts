import { expect, test, type Request } from "@playwright/test";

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

const example = "https://github.com/Atlas/web/pull/142";
const pullRequest = {
  repository: "Atlas/web",
  number: 142,
  title: "Add search",
  author: "sam",
  description: "Search all pages",
  base: { branch: "main", sha: "a9d1738" + "a".repeat(33) },
  head: { branch: "search", sha: "3dc8ae9" + "b".repeat(33) },
  changedFiles: 6,
  additions: 128,
  deletions: 42,
};

for (const activation of ["field Enter", "click", "button Enter", "button Space"]) {
  test(`${activation} submits once without navigating`, async ({
    page,
  }) => {
    const pending = Promise.withResolvers<void>();
    await page.route("**/api/previews", async (route) => {
      await pending.promise;
      await route.fulfill({ json: pullRequest });
    });
    await page.goto("/");
    const field = page.getByRole("textbox", {
      name: "GitHub pull request URL",
    });
    const preview = page.getByRole("button", { name: "Preview" });
    const status = page.getByRole("status");
    const requests: Request[] = [];
    page.on("request", (request) => {
      if (
        request.isNavigationRequest() ||
        ["fetch", "xhr"].includes(request.resourceType())
      ) {
        requests.push(request);
      }
    });

    await field.pressSequentially(example);
    expect(requests).toHaveLength(0);
    if (activation === "field Enter") {
      await field.press("Enter");
    } else if (activation === "click") {
      await preview.click();
    } else {
      await page.keyboard.press("Tab");
      await expect(preview).toBeFocused();
      await page.keyboard.press(activation === "button Enter" ? "Enter" : "Space");
    }

    await expect(status).toHaveText("Loading preview…");
    await expect(status).toBeVisible();
    await expect(field).toBeEditable();
    await expect(preview).toBeDisabled();
    // Exercise a real pointer event on the focusable, aria-disabled button.
    await preview.click({ force: true });
    await preview.press("Enter");
    await preview.press("Space");
    await field.press("Enter");
    await expect(status).toHaveText("Loading preview…");
    await expect.poll(() => requests.length).toBe(1);
    const [request] = requests;
    expect(request.url()).toBe(new URL("/api/previews", page.url()).href);
    expect(request.method()).toBe("POST");
    expect(request.headers()["content-type"]).toBe("application/json");
    expect(request.postDataJSON()).toEqual({ url: example });

    pending.resolve();
    await expect(status).toHaveText("Preview loaded for Atlas/web #142.");
    await expect(status).toBeVisible();
    await expect(preview).toBeEnabled();
    await expect(field).toHaveValue(example);
    await expect(page).toHaveURL("/");
    const card = page.getByRole("region", { name: "Pull request preview" });
    await expect(card.getByText("3dc8ae9", { exact: true })).toBeVisible();
    await field.fill(example.slice(0, -1));
    await expect(field).toHaveValue(example.slice(0, -1));
    await expect(status).toBeEmpty();
    await expect(card).toHaveCount(0);
    expect(requests).toHaveLength(1);
  });
}

test("preview recovery updates the URL guidance after an edit", async ({ page }) => {
  const issue = example.replace("/pull/", "/issues/");
  await page.route("**/api/previews", (route) => {
    const invalid = route.request().postDataJSON().url === issue;
    const code = invalid ? "invalid_pr_url" : "pr_unavailable";
    return route.fulfill({
      status: invalid ? 400 : 404,
      json: { error: { code, message: "Internal details" } },
    });
  });
  await page.goto("/");
  const field = page.getByRole("textbox");
  const status = page.getByRole("status");
  await field.fill(issue);
  await field.press("Enter");
  await expect(status).toContainText("https://github.com/owner/repo/pull/123");
  await expect(field).toHaveValue(issue);
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await field.fill(example);
  await expect(status).toBeEmpty();
  await expect(field).not.toHaveAttribute("aria-invalid", "true");
  await field.press("Enter");
  await expect(field).toHaveAccessibleDescription(/URL.*current.*public/i);
  await expect(field).toHaveValue(example);
  await expect(page.locator("body")).not.toContainText("Internal details");
});

test("preview recovery waits for manual retry after the rate limit expires", async ({
  page,
}) => {
  await page.clock.install();
  const requests: Request[] = [];
  await page.route("**/api/previews", (route) => {
    requests.push(route.request());
    if (requests.length === 1) {
      return route.fulfill({
        status: 429,
        json: {
          error: {
            code: "github_rate_limited",
            message: "Internal details",
            retryAfterSeconds: 30,
          },
        },
      });
    }
    return route.fulfill({ json: pullRequest });
  });
  await page.goto("/");
  const field = page.getByRole("textbox");
  const status = page.getByRole("status");
  await field.fill(example);
  await field.press("Enter");
  await expect(status).toHaveText(/try again in 30 seconds/i);
  await expect(page.locator("body")).not.toContainText("Internal details");
  await page.clock.fastForward(31_000);
  await expect(field).toHaveValue(example);
  await expect(field).toBeEditable();
  expect(requests).toHaveLength(1);

  await page.getByRole("button", { name: "Preview" }).click();
  await expect(status).toHaveText("Preview loaded for Atlas/web #142.");
  const card = page.getByRole("region", { name: "Pull request preview" });
  await expect(card).toBeVisible();
  expect(requests).toHaveLength(2);
  expect(requests[1].postDataJSON()).toEqual({ url: example });
});

test("preview keeps markup literal and exposes both commits by keyboard", async ({
  page,
}) => {
  const imageUrl = "https://example.invalid/pixel.png";
  const description = `**Search** <img src="${imageUrl}">`;
  const imageRequests: string[] = [];
  await page.route(imageUrl, (route) => {
    imageRequests.push(route.request().url());
    return route.abort();
  });
  await page.route("**/api/previews", (route) =>
    route.fulfill({ json: { ...pullRequest, description } }),
  );
  await page.goto("/");
  await page.getByRole("textbox").fill(example);
  await page.getByRole("button", { name: "Preview" }).press("Enter");
  const card = page.getByRole("region", { name: "Pull request preview" });
  await expect(card.getByText(description, { exact: true })).toBeVisible();
  await expect(card.locator("img")).toHaveCount(0);

  for (const [label, revision] of [
    ["Source", pullRequest.head],
    ["Target", pullRequest.base],
  ] as const) {
    const summary = card.locator("summary").filter({ hasText: label });
    await expect(
      summary.getByText(revision.branch, { exact: true }),
    ).toBeVisible();
    await expect(
      summary.getByText(revision.sha.slice(0, 7), { exact: true }),
    ).toBeVisible();
    const fullSha = card.getByText(revision.sha, { exact: true });
    await expect(fullSha).toBeHidden();
    await page.keyboard.press("Tab");
    await expect(summary).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(fullSha).toBeVisible();
  }
  expect(imageRequests).toEqual([]);
});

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
  const pending = Promise.withResolvers<void>();
  await page.route("**/api/previews", async (route) => {
    await pending.promise;
    await route.fulfill({
      status: 502,
      json: { error: { code: "github_unavailable", message: "Lookup failed" } },
    });
  });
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
  await page.keyboard.press("Enter");
  const status = page.getByRole("status");
  await expect(status).toHaveText("Loading preview…");
  await expect(preview).toBeFocused();
  const team = page.getByRole("list", { name: "Review team" });
  for (const element of [label, preview, status, team]) {
    await expect(element).toBeVisible();
    await expect(element).toHaveCSS("animation-name", "none");
    await expect(element).toHaveCSS("transition-duration", "0s");
  }
  pending.resolve();
  await expect(status).toHaveText(/try again/i);
  await expect(status).toBeVisible();
  await expect(preview).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(example);
  await field.fill(example.slice(0, -1));
  await expect(status).toBeEmpty();
});
