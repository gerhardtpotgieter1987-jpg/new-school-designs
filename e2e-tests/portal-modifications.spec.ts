import { test, expect } from "@playwright/test";

test("submits a modification request and returns to My Requests", async ({ page }) => {
  const originalRequest = {
    request_number: "NSD-2026-000001",
    business_name: "Taylor Studio",
    contact_email: "taylor@example.com",
    status: "open",
    submitted_at: "2026-01-10T12:00:00.000Z",
    due_at: "2026-01-20T12:00:00.000Z",
    notification_sent: true,
  };
  await page.route("**/api/auth/get-session", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ user: { id: "user-1", name: "Taylor Example", email: "taylor@example.com", emailVerified: true } }),
  }));
  await page.route("**/api/portal/project", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ project: null, files: [], pageLimit: 1 }),
  }));
  await page.route("**/api/portal/requests", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ requests: [originalRequest] }),
  }));
  await page.route("**/api/portal/requests/modifications", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ request: { ...originalRequest, request_number: "NSD-2026-000002" } }),
  }));

  await page.goto("/portal");
  await expect(page.getByRole("heading", { name: "Your project requests" })).toBeVisible();
  await expect(page.getByRole("button", { name: "New Site Form" })).toHaveCount(0);
  await page.getByRole("button", { name: "Request Modifications" }).click();
  await page.getByLabel("Project request").selectOption("NSD-2026-000001");
  await page.getByLabel("Modifications needed").fill("Update the contact page details.");
  await page.getByRole("button", { name: "Submit modifications" }).click();

  await expect(page.getByRole("heading", { name: "Your project requests" })).toBeVisible();
  await expect(page.getByText("NSD-2026-000002")).toBeVisible();
});
