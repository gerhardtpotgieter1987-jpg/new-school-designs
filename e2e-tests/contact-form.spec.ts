import { test, expect } from "@playwright/test";

test("submits a contact enquiry", async ({ page }) => {
  let submitted: { name: string; email: string; message: string } | undefined;
  await page.route("**/api/contact", async (route) => {
    submitted = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });

  await page.goto("/");
  await page.getByLabel("Your name").fill("Taylor Example");
  await page.getByLabel("Email address").fill("taylor@example.com");
  await page.getByLabel("What are you looking to build?").fill("A new business website");
  await page.getByRole("button", { name: "Send your enquiry" }).click();

  await expect(page.getByText("Thanks! Your enquiry has been emailed to our team.")).toBeVisible();
  expect(submitted).toEqual({ name: "Taylor Example", email: "taylor@example.com", message: "A new business website" });
});
