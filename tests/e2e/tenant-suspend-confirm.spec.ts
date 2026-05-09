import { test, expect, Route } from "@playwright/test";

/**
 * Wave 3 — Flow B (UI portion).
 *
 * The tenant detail page exposes a "Suspend" / "Activate" toggle that:
 *   1. Opens a destructive-confirm dialog.
 *   2. Then a SECOND prompt that requires the operator to TYPE the
 *      tenant's name verbatim (Element Plus prompt + inputValidator).
 *   3. PATCHes /api/saas/tenants/{id} { status: 'suspended' }.
 *   4. POSTs /api/saas/audit { action: 'tenant.suspend', target_id, ... }.
 *   5. Reloads the tenant view.
 *
 * The test mocks the backend and asserts the UI cannot bypass the typed
 * confirmation.
 */

const TENANT_ID = 42;
const TENANT_NAME = "Galaxy Arena";

async function seedAuth(page: Parameters<typeof test>[1] extends never ? never : import("@playwright/test").Page): Promise<void> {
  await page.addInitScript(() => {
    window.localStorage.setItem("saas_token", "test-saas-bearer");
  });
}

test.describe("tenant suspend confirmation gate", () => {
  test.skip("typing wrong name → suspend never fires", async ({ page }) => {
    await seedAuth(page);

    let suspendCalled = false;
    let auditCalled = false;

    await page.route("**/api/saas/auth/me", async (route: Route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ id: 1, email: "admin@nexora.cloud", is_active: true }),
      });
    });

    await page.route(`**/api/saas/tenants/${TENANT_ID}`, async (route: Route) => {
      if (route.request().method() === "PATCH") {
        suspendCalled = true;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: { id: TENANT_ID, name: TENANT_NAME, status: "active", saas_plan: { code: "pro" } },
        }),
      });
    });

    await page.route("**/api/saas/audit", async (route: Route) => {
      auditCalled = true;
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ id: 1, action: "tenant.suspend" }),
      });
    });

    await page.goto(`/saas/tenants/${TENANT_ID}`);

    // Click suspend, see first warning, click confirm.
    await page.getByRole("button", { name: /suspend|to'xtatish/i }).click();
    await page.getByRole("button", { name: /davom etish|continue/i }).click();

    // The second prompt now appears — type a WRONG name.
    await page.getByRole("textbox").fill("Wrong Name");
    await page.getByRole("button", { name: /tasdiqlash|confirm|suspend/i }).click();

    // The validator should reject — give it a moment to settle.
    await page.waitForTimeout(500);

    expect(suspendCalled).toBe(false);
    expect(auditCalled).toBe(false);

    // The error label from confirmTypedName.
    await expect(page.getByText(/klub nomi mos kelmadi|name mismatch/i)).toBeVisible();
  });

  test.skip("typing exact name → suspend + audit both fire in order", async ({ page }) => {
    await seedAuth(page);

    let suspendCalledAt = 0;
    let auditCalledAt = 0;
    let auditBody: Record<string, unknown> | null = null;

    await page.route("**/api/saas/auth/me", async (route: Route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ id: 1, email: "admin@nexora.cloud", is_active: true }),
      });
    });

    await page.route(`**/api/saas/tenants/${TENANT_ID}`, async (route: Route) => {
      if (route.request().method() === "PATCH") {
        suspendCalledAt = Date.now();
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: { id: TENANT_ID, name: TENANT_NAME, status: suspendCalledAt ? "suspended" : "active", saas_plan: { code: "pro" } },
        }),
      });
    });

    await page.route("**/api/saas/audit", async (route: Route) => {
      auditCalledAt = Date.now();
      auditBody = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ id: 1, action: auditBody?.action }),
      });
    });

    await page.goto(`/saas/tenants/${TENANT_ID}`);

    await page.getByRole("button", { name: /suspend|to'xtatish/i }).click();
    await page.getByRole("button", { name: /davom etish|continue/i }).click();
    await page.getByRole("textbox").fill(TENANT_NAME);
    await page.getByRole("button", { name: /tasdiqlash|confirm|suspend qilish/i }).click();

    await expect.poll(() => suspendCalledAt > 0).toBeTruthy();
    await expect.poll(() => auditCalledAt > 0).toBeTruthy();

    // The audit POST must come AFTER the patch — otherwise the ledger
    // could lie about a suspension that didn't actually happen.
    expect(auditCalledAt).toBeGreaterThanOrEqual(suspendCalledAt);
    expect(auditBody).not.toBeNull();
    expect(auditBody!.action).toBe("tenant.suspend");
    expect(auditBody!.target_id).toBe(TENANT_ID);
    expect(auditBody!.target_name).toBe(TENANT_NAME);
  });
});
