import { test, expect } from "@playwright/test";

test("submits a contact enquiry through the server relay", async ({ page }) => {
  let submittedUrl = "";
  let submittedBody: Record<string, unknown> = {};
  await page.route("https://splitforms.com/api/submit", async (route) => {
    submittedUrl = route.request().url();
    submittedBody = route.request().postDataJSON();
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
  expect(submittedBody).toMatchObject({ name: "Taylor Example", email: "taylor@example.com", message: "A new business website" });
  expect(submittedBody).not.toHaveProperty("access_key");
});

 test("keeps the Splitforms access key out of the browser request", async ({ page }) => {
  let requestBody: Record<string, unknown> = {};
  await page.route("**/api/forms/submit", async (route) => {
    requestBody = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true }) });
  });
  await page.goto("/");
  await page.getByLabel("Your name").fill("Taylor Example");
  await page.getByLabel("Email address").fill("taylor@example.com");
  await page.getByLabel("What are you looking to build?").fill("A new business website");
  await page.getByRole("button", { name: "Send your enquiry" }).click();
  await expect(page.getByText("Thanks! Your enquiry has been sent.")).toBeVisible();
  expect(requestBody).not.toHaveProperty("access_key");
});
