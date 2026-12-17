import { test, expect } from "@playwright/test";

const originalRequest = {
  request_number: "NSD-2026-000001",
  business_name: "Taylor Studio",
  contact_email: "taylor@example.com",
  status: "open",
  submitted_at: "2026-01-10T12:00:00.000Z",
  due_at: "2026-01-20T12:00:00.000Z",
  notification_sent: true,
};

async function mockPortal(page: import("@playwright/test").Page) {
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
}

test("submits a modification request and returns to My Requests", async ({ page }) => {
  await mockPortal(page);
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
  await expect(page.getByText("NSD-2026-000002", { exact: true })).toBeVisible();
});

test("reopens a request form for editing and saves changes", async ({ page }) => {
  await mockPortal(page);
  await page.route("**/api/portal/requests/NSD-2026-000001", async route => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ request: { ...originalRequest, request_details: { businessName: "Taylor Studio", websiteDescription: "A design studio", pages: [{ title: "Home", sections: [] }] } } }) });
    } else {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ requestNumber: originalRequest.request_number }) });
    }
  });

  await page.goto("/portal");
  await page.getByRole("button", { name: "Edit request" }).click();
  await expect(page.getByRole("button", { name: "Save request changes" })).toBeVisible();
  await expect(page.getByLabel("What does your business do?")).toHaveValue("A design studio");
  await expect(page.getByLabel("Phone number")).toBeVisible();
  await page.getByLabel("Phone number").fill("073 123 4567");
  await page.getByLabel("What does your business do?").fill("A creative design studio");
  await page.getByRole("button", { name: "Save request changes" }).click();
  await expect(page.getByText("Request NSD-2026-000001 updated. Our team has been notified of the changes.")).toBeVisible();
});
