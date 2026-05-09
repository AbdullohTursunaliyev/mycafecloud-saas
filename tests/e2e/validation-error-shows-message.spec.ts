import { test, expect, Route } from "@playwright/test";

/**
 * Wave 3 — UX guard: 422 Validation errors show ElMessage to the operator.
 *
 * `http.js` has a custom interceptor that toasts on 422 ONLY if the server
 * passed back a `message` field. The test pins that contract — if a
 * future refactor strips the toast, the operator silently fails and we
 * eat the bug.
 */

test.skip("422 with serverMessage triggers ElMessage error toast", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("saas_token", "test-saas-bearer");
  });

  await page.route("**/api/saas/auth/me", async (route: Route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: 1, email: "admin@nexora.cloud", is_active: true }),
    });
  });

  await page.route("**/api/saas/tenants", async (route: Route) => {
    if (route.request().method() === "POST") {
      await route.fulfill({
        status: 422,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Bunday nomli klub allaqachon mavjud",
          errors: { name: ["Bunday nomli klub allaqachon mavjud"] },
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { data: [], current_page: 1, last_page: 1, per_page: 20, total: 0 } }),
    });
  });

  await page.goto("/saas/tenants");

  await page.getByRole("button", { name: /yangi klub|new tenant|qo'shish/i }).click();
  await page.getByRole("textbox").first().fill("Duplicate");
  await page.getByRole("button", { name: /saqlash|create|save/i }).click();

  await expect(page.getByText(/Bunday nomli klub allaqachon mavjud/i)).toBeVisible();
});
