import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60000,
  expect: { timeout: 10000 },
  workers: 1,
  use: {
    baseURL: "http://localhost:5173",
    browserName: "chromium",
    launchOptions: { executablePath: process.env.BROWSER_EXECUTABLE },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: [
    {
      command: "tsx server/src/index.ts",
      url: "http://127.0.0.1:4000/api/ready",
      reuseExistingServer: false,
      env: {
        NODE_ENV: "test",
        PORT: "4000",
        MONGODB_URI: "mongodb://127.0.0.1:27017/securevault_e2e_test",
        APP_ORIGIN: "http://localhost:5173",
      },
    },
    {
      command: "vite --config client/vite.config.ts --host localhost",
      url: "http://localhost:5173",
      reuseExistingServer: false,
    },
  ],
});
