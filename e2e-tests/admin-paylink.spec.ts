import { test, expect } from "@playwright/test";

test("generates a recurring hosting payment link for a customer", async ({ page }) => {
  await page.route("**/api/auth/get-session", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ user: { id: "admin-1", name: "Admin Example", email: "admin@example.com", emailVerified: true } }),
  }));
  await page.route("**/api/admin/dashboard", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ admin: { name: "Admin Example", email: "admin@example.com" }, payments: [], leads: [], requests: [], warnings: [] }),
  }));
  let submittedBody: Record<string, unknown> = {};
  await page.route("**/api/admin/paylinks", async route => {
    submittedBody = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ authorizationUrl: "https://checkout.paystack.com/renewal-link" }),
    });
  });

  await page.goto("/admin");
  await page.getByLabel("Customer name").fill("Taylor Example");
  await page.getByLabel("Customer email").fill("taylor@example.com");
  await page.getByLabel("Phone number").fill("073 123 4567");
  await page.getByLabel("Business name").fill("Taylor Studio");
  await page.getByRole("button", { name: "Generate R499 recurring link" }).click();

  await expect(page.getByRole("link", { name: "https://checkout.paystack.com/renewal-link" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
  expect(submittedBody).toMatchObject({ email: "taylor@example.com", name: "Taylor Example", businessName: "Taylor Studio" });
});
