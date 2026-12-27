import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3175";

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL, browserName: "chromium", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 375, height: 812 } } },
  ],
  webServer: {
    command: "pnpm run build && pnpm start --hostname 127.0.0.1 --port 3175",
    url: baseURL,
    timeout: 120_000,
  },
});
