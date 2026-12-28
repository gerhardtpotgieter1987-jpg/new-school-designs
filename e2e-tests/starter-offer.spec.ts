import { test, expect } from "@playwright/test";

test("shows Starter as a recurring R499 monthly package", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Hosting & maintenance — R499/month")).toHaveCount(3);
  await expect(page.getByText("Business email hosting included")).toHaveCount(3);
  await page.getByRole("button", { name: "Subscribe to Starter" }).click();
  await expect(page.locator("#checkout-title")).toHaveText("Starter");
  await expect(page.getByText("R499 per month in ZAR for hosting and website maintenance. Your subscription renews monthly.")).toBeVisible();
});

test("offers recurring hosting and maintenance at R499 per month", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Subscribe to monthly hosting and maintenance" }).click();
  await expect(page.locator("#checkout-title")).toHaveText("Hosting and maintenance");
  await expect(page.getByText("R499 per month in ZAR for hosting and website maintenance. Your subscription renews monthly.")).toBeVisible();
});

test("shows the monthly add-on after Growth or Pro one-time purchase", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pay for Growth" }).click();
  await expect(page.getByText(/After payment, you’ll continue to the R499\/month recurring hosting and maintenance checkout\./)).toBeVisible();
});
