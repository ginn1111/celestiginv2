import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3100);
// The API gets its own port next to the web port so parallel worktrees never share one.
const apiPort = Number(process.env.E2E_API_PORT ?? port + 1000);
const databaseUrl =
  process.env.DATABASE_URL ??
  "postgresql://celestigin:celestigin@localhost:5432/celestigin";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      testIgnore: /camera\.spec\.ts/,
    },
    {
      // Chromium's fake camera: a moving test pattern, granted without a prompt.
      name: "chromium-camera",
      testMatch: /camera\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        permissions: ["camera"],
        launchOptions: {
          args: [
            "--use-fake-device-for-media-stream",
            "--use-fake-ui-for-media-stream",
          ],
        },
      },
    },
  ],
  webServer: [
    {
      // Migrates the database, then serves the real API. Each test uses a fresh
      // browser context, so each gets a new anonymous user and shares no rows.
      command: `uv run alembic upgrade head && uv run fastapi run --port ${apiPort}`,
      cwd: "../api",
      env: { DATABASE_URL: databaseUrl },
      url: `http://localhost:${apiPort}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      // Production build, so e2e also proves the app builds. API_ORIGIN is
      // fixed at build time and points /api/* at the server above.
      command: `pnpm build && pnpm start --port ${port}`,
      env: { API_ORIGIN: `http://localhost:${apiPort}` },
      url: `http://localhost:${port}`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
