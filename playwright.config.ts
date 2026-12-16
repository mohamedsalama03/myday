import { defineConfig } from "@playwright/test";

const preview = "http://127.0.0.1:3110";
const receipt = "http://127.0.0.1:3111";

export default defineConfig({
  testDir: "./tests",
  workers: 2,
  reporter: "list",
  use: { locale: "ar", timezoneId: "Africa/Tripoli" },
  webServer: [
    {
      command: "npm run start -- --hostname 127.0.0.1 --port 3110",
      env: { WEDDING_SUBMISSION_PATH: "" },
      url: preview,
    },
    {
      command: "npm run start -- --hostname 127.0.0.1 --port 3111",
      env: { WEDDING_SUBMISSION_PATH: "/api/wedding-details" },
      url: receipt,
    },
  ],
  projects: [
    {
      name: "mobile",
      testMatch: /(?:journey|entrance)\.spec\.ts/,
      use: { baseURL: preview, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    },
    {
      name: "desktop",
      testMatch: /(?:journey|entrance)\.spec\.ts/,
      use: { baseURL: preview, viewport: { width: 1440, height: 960 } },
    },
    {
      name: "webkit-mobile",
      testMatch: /(?:journey|entrance)\.spec\.ts/,
      use: { browserName: "webkit", baseURL: preview, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
    {
      name: "firefox-desktop",
      testMatch: "journey.spec.ts",
      use: { browserName: "firefox", baseURL: preview, viewport: { width: 1440, height: 960 } },
    },
    {
      name: "receipt",
      testMatch: "receipt.spec.ts",
      use: { baseURL: receipt, viewport: { width: 360, height: 800 } },
    },
  ],
});
