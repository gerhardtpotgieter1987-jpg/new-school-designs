import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import { sql } from "../../../utils/db";

const fields = [
  "businessName",
  "websiteDescription",
  "targetAudience",
  "pagesNeeded",
  "styleReferences",
  "requiredFeatures",
  "contactEmail",
  "phoneNumber",
] as const;
const limits = [120, 5000, 1500, 1500, 2000, 3000, 254, 30];

function addWorkingDays(date: Date, count: number) {
  const result = new Date(date);
  let added = 0;
  while (added < count) {
    result.setUTCDate(result.getUTCDate() + 1);
    const weekday = result.getUTCDay();
    if (weekday !== 0 && weekday !== 6) added++;
  }
  return result;
}

export default defineHandler(async (event) => {
  const userId = event.context.userId as string;
  const body = await readBody<Record<string, unknown>>(event);
  const values = fields.map(
    (field) => (typeof body?.[field] === "string" ? (body[field] as string).trim() : ""),
  );
  if (values.some((value, index) => value.length > limits[index])) {
    throw createError({ statusCode: 400, statusMessage: "One or more fields exceed the allowed length." });
  }

  const [businessName, websiteDescription, targetAudience, pagesNeeded, styleReferences, requiredFeatures, providedEmail, phoneNumber] = values;
  const email = providedEmail || (typeof body?.accountEmail === "string" ? body.accountEmail.trim() : "");
  if (!businessName || !websiteDescription || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError({ statusCode: 400, statusMessage: "Business name, website description, and a valid contact email are required." });
  }

  const uploadedFiles = await sql`SELECT file_name FROM public.customer_project_files WHERE user_id = ${userId} ORDER BY created_at DESC`;
  const fileNames = uploadedFiles.map((file) => String(file.file_name));

  // Parse pages_needed as JSON if possible, otherwise keep as raw string.
  let pagesDetails: unknown = pagesNeeded;
  try {
    const parsed = JSON.parse(pagesNeeded);
    if (Array.isArray(parsed)) pagesDetails = parsed;
  } catch {
    // Not JSON — keep the raw string.
  }

  const details = {
    businessName,
    websiteDescription,
    targetAudience,
    phoneNumber,
    pages: pagesDetails,
    styleReferences,
    requiredFeatures,
    uploadedFiles: fileNames,
  };
  const dueAt = addWorkingDays(new Date(), 7);
  const [inserted] = await sql`INSERT INTO public.customer_requests (user_id, business_name, contact_email, request_details, due_at) VALUES (${userId}, ${businessName}, ${email}, ${JSON.stringify(details)}, ${dueAt.toISOString()}) RETURNING id, submitted_at, due_at, status`;
  const [request] = await sql`UPDATE public.customer_requests SET request_number = 'NSD-' || to_char(submitted_at AT TIME ZONE 'UTC', 'YYYY') || '-' || lpad(id::text, 6, '0') WHERE id = ${inserted.id} RETURNING request_number, business_name, contact_email, status, submitted_at, due_at, notification_sent`;

  const message = [
    `New website project request: ${request.request_number}`,
    `Business: ${businessName}`,
    `Customer email: ${email}`,
    `Customer phone: ${phoneNumber || "Not provided"}`,
    `Submitted: ${new Date(request.submitted_at).toISOString()}`,
    `Seven-working-day due date: ${new Date(request.due_at).toISOString()}`,
    "",
    `Business description:\n${websiteDescription}`,
    `Target audience:\n${targetAudience || "Not provided"}`,
    `Pages:\n${pagesNeeded || "Not provided"}`,
    `Style and references:\n${styleReferences || "Not provided"}`,
    `Features and forms:\n${requiredFeatures || "Not provided"}`,
    `Uploaded reference files:\n${fileNames.length ? fileNames.join("\n") : "None"}`,
  ].join("\n\n");

  let notificationSent = false;
  let notificationError = "";
  try {
    const accessKey = process.env.SPLITFORMS_ACCESS_KEY;
    if (!accessKey) throw new Error("Splitforms access key is not configured.");
    const response = await fetch("https://splitforms.com/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ access_key: accessKey, subject: `New project request ${request.request_number}: ${businessName}`, name: businessName, email, request_number: request.request_number, message }),
    });
    const result = await response.json() as { success?: boolean; message?: string };
    notificationSent = response.ok && result.success === true;
    if (!notificationSent) notificationError = typeof result.message === "string" ? result.message.slice(0, 300) : "Splitforms did not confirm delivery.";
  } catch {
    notificationError = "Could not connect to Splitforms.";
  }

  await sql`UPDATE public.customer_requests SET notification_sent = ${notificationSent}, notification_error = ${notificationError || null} WHERE id = ${inserted.id}`;
  return { request: { ...request, notification_sent: notificationSent } };
});
