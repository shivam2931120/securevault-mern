import { defineConfig } from "@playwright/test";
const testUri =
  process.env.E2E_MONGODB_URI ??
  `mongodb://127.0.0.1:27017/securevault_e2e_${process.pid}_${Date.now()}_test`;
if (!/^securevault_[a-z0-9_]*_test$/.test(new URL(testUri).pathname.slice(1)))
  throw new Error("Refusing a non-test E2E database");
process.env.E2E_MONGODB_URI = testUri;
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
      command: "tsx tests/e2e/server.ts",
      url: "http://127.0.0.1:4000/api/ready",
      reuseExistingServer: false,
      env: {
        NODE_ENV: "test",
        PORT: "4000",
        MONGODB_URI: testUri,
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
