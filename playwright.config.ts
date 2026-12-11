import {defineConfig} from "@playwright/test";

const port = 45191;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: true,
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 30_000,
  reporter: "list",
  outputDir: ".local-tools/browser-results",

  use: {
    baseURL,
    browserName: "chromium",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    reducedMotion: "reduce",
  },

  projects: [
    {
      name: "desktop",
      use: {
        viewport: {width: 1440, height: 900},
        deviceScaleFactor: 1,
      },
    },
    {
      name: "mobile",
      use: {
        viewport: {width: 390, height: 844},
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    },
  ],

  webServer: {
    command: `npm run start -- --hostname 127.0.0.1 --port ${port}`,
    url: `${baseURL}/en`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
