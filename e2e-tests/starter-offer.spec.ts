import { test, expect } from "@playwright/test";

test("shows Starter as a recurring R499 monthly package", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Hosting included", { exact: true })).toBeVisible();
  await expect(page.getByText("Ongoing maintenance", { exact: true })).toBeVisible();
  await expect(page.getByText("per month · recurring").first()).toBeVisible();
  await page.getByRole("button", { name: "Subscribe to Starter" }).click();
  await expect(page.locator("#checkout-title")).toHaveText("Starter");
  await expect(page.getByText("R499 per month in ZAR for hosting and website maintenance. Your subscription renews monthly.")).toBeVisible();
});

test("offers recurring hosting and maintenance at R499 per month", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("R499")).toBeVisible();
  await expect(page.getByText("per month · recurring").last()).toBeVisible();
  await page.getByRole("button", { name: "Subscribe to monthly hosting and maintenance" }).click();
  await expect(page.locator("#checkout-title")).toHaveText("Hosting and maintenance");
  await expect(page.getByText("R499 per month in ZAR for hosting and website maintenance. Your subscription renews monthly.")).toBeVisible();
});
