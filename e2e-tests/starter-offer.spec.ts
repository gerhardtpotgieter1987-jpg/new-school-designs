import { test, expect } from "@playwright/test";

test("shows the free Starter package with twelve months included", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Hosting included for 12 months")).toBeVisible();
  await expect(page.getByText("Maintenance included for 12 months")).toBeVisible();
  await page.getByRole("button", { name: "Get Starter free" }).click();
  await expect(page.locator("#checkout-title")).toHaveText("Starter");
  await expect(page.getByText("Your Starter website includes hosting and maintenance for 12 months at no cost.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Request my free Starter website" })).toBeVisible();
});

test("offers recurring hosting and maintenance at R499 per month", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("R499")).toBeVisible();
  await expect(page.getByText("per month · recurring")).toBeVisible();
  await page.getByRole("button", { name: "Subscribe to monthly hosting and maintenance" }).click();
  await expect(page.locator("#checkout-title")).toHaveText("Hosting and maintenance");
  await expect(page.getByText("R499 per month in ZAR for hosting and website maintenance. Your subscription renews monthly.")).toBeVisible();
});
