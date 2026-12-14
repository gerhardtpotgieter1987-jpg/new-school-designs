import { test, expect } from "@playwright/test";

test("submits a contact enquiry through Splitforms", async ({ page }) => {
  let submittedUrl = "";
  await page.route("https://splitforms.com/api/submit", async (route) => {
    submittedUrl = route.request().url();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ success: true }),
    });
  });

  await page.goto("/");
  await page.getByLabel("Your name").fill("Taylor Example");
  await page.getByLabel("Email address").fill("taylor@example.com");
  await page.getByLabel("What are you looking to build?").fill("A new business website");
  await page.getByRole("button", { name: "Send your enquiry" }).click();

  await expect(page.getByText("Thanks! Your enquiry has been sent.")).toBeVisible();
  expect(submittedUrl).toBe("https://splitforms.com/api/submit");
});
