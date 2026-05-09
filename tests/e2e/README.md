# mycafecloud-saas — Playwright e2e tests (Wave 3)

Mirrors the cp-nexora-v2 setup. Same Playwright tooling, separate runner.

## What's tested

| File                                          | Flow            | What it asserts                                                              |
| --------------------------------------------- | --------------- | ---------------------------------------------------------------------------- |
| `tenant-suspend-confirm.spec.ts`              | B               | Suspend requires typed name; on confirm, audit POST fires; ledger updates    |
| `validation-error-shows-message.spec.ts`      | UX              | 422 from API surfaces ElMessage error inline                                 |
| `interceptor-401-redirects-to-login.spec.ts`  | session expiry  | Any 401 from API → localStorage cleared + redirect to /saas/login            |

## One-time setup

```bash
cd /Users/user/Desktop/GitHub/mycafecloud-saas
npm install -D @playwright/test
npx playwright install chromium
```

## Adding a `playwright.config.ts`

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:5173", // vite default
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
```

## Run

```bash
npm run test:e2e
```

(Add `"test:e2e": "playwright test"` to `package.json` scripts.)

## Why ElMessage assertions are brittle

Element Plus renders ElMessage as a portal at the document body. Tests
locate it via `getByText(...)` instead of CSS class selectors, so a future
theme change won't break them. Confirmed against `confirmTypedName` which
uses `ElMessageBox.prompt(...)` with an `inputValidator`.
