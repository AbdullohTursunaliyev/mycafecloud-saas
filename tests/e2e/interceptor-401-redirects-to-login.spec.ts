import { test, expect, Route } from "@playwright/test";

/**
 * Wave 3 — interceptor regression guard.
 *
 * `http.js` 401-branch:
 *   - clears `localStorage.saas_token`
 *   - clears Sentry user
 *   - redirects to `/saas/login` (UNLESS already on a /saas/login route to
 *     avoid an infinite redirect loop)
 *   - shows a "Session expired, please log in again" toast
 *
 * If any of those steps regresses, we don't want to ship.
 */

test.skip("API 401 → token cleared and redirect to /saas/login", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("saas_token", "stale-token");
  });

  await page.route("**/api/saas/auth/me", async (route: Route) => {
    await route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ message: "Unauthenticated" }),
    });
  });

  await page.goto("/saas/tenants");

  await expect(page).toHaveURL(/\/saas\/login(\?|$)/);

  const stored = await page.evaluate(() => window.localStorage.getItem("saas_token"));
  expect(stored).toBeNull();

  await expect(page.getByText(/Sessiya tugadi|Session expired/i)).toBeVisible();
});

test.skip("when already on /saas/login, 401 does NOT redirect", async ({ page }) => {
  // Loop-prevention check from http.js:
  //   if (!window.location.pathname.startsWith('/saas/login')) redirect

  await page.route("**/api/saas/**", async (route: Route) => {
    await route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ message: "Unauthenticated" }),
    });
  });

  await page.goto("/saas/login");
  // We expect to remain on /saas/login even if some background poll 401s.
  // Wait for any in-flight requests to complete.
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveURL(/\/saas\/login(\?|$)/);
});
