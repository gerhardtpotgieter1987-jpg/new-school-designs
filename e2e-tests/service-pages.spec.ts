import { test, expect } from "@playwright/test";

test("navigates the five public service pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Websites and apps/ })).toBeVisible();
  await page.getByRole("link", { name: "Websites", exact: true }).first().click();
  await expect(page).toHaveURL(/\/websites$/);
  await expect(page.getByRole("heading", { name: /Websites that/ })).toBeVisible();

  await page.getByRole("link", { name: "Applications", exact: true }).first().click();
  await expect(page).toHaveURL(/\/applications$/);
  await expect(page.getByRole("heading", { name: /Make everyday work/ })).toBeVisible();

  await page.getByRole("link", { name: "E-commerce", exact: true }).first().click();
  await expect(page).toHaveURL(/\/ecommerce$/);
  await expect(page.getByRole("heading", { name: /A smoother way/ })).toBeVisible();

  await page.getByRole("link", { name: "Contact us" }).first().click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByRole("heading", { name: /Tell us what/ })).toBeVisible();
  await expect(page.getByLabel("Your name")).toBeVisible();
  await expect(page.getByRole("link", { name: /WhatsApp 073 421 9284/ })).toBeVisible();
});
