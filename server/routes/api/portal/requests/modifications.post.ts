import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import { sql } from "../../../../utils/db";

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
  const body = await readBody<{ requestNumber?: unknown; modifications?: unknown }>(event);
  const requestNumber = typeof body?.requestNumber === "string" ? body.requestNumber.trim() : "";
  const modifications = typeof body?.modifications === "string" ? body.modifications.trim() : "";
  if (!requestNumber || !modifications || modifications.length > 5000) {
    throw createError({ statusCode: 400, statusMessage: "Choose a project request and describe the changes (up to 5,000 characters)." });
  }

  const [original] = await sql`SELECT request_number, business_name, contact_email FROM public.customer_requests WHERE request_number = ${requestNumber} AND user_id = ${userId} LIMIT 1`;
  if (!original) throw createError({ statusCode: 404, statusMessage: "Project request not found." });

  const dueAt = addWorkingDays(new Date(), 7);
  const details = { requestType: "modification", relatedRequestNumber: requestNumber, modifications };
  const [inserted] = await sql`INSERT INTO public.customer_requests (user_id, business_name, contact_email, request_details, due_at) VALUES (${userId}, ${original.business_name}, ${original.contact_email}, ${JSON.stringify(details)}, ${dueAt.toISOString()}) RETURNING id`;
  const [request] = await sql`UPDATE public.customer_requests SET request_number = 'NSD-' || to_char(submitted_at AT TIME ZONE 'UTC', 'YYYY') || '-' || lpad(id::text, 6, '0') WHERE id = ${inserted.id} RETURNING request_number, business_name, contact_email, status, submitted_at, due_at, notification_sent`;

  let notificationSent = false;
  let notificationError = "";
  try {
    const accessKey = process.env.SPLITFORMS_ACCESS_KEY;
    if (!accessKey) throw new Error("Splitforms access key is not configured.");
    const response = await fetch("https://splitforms.com/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: accessKey,
        subject: `Project modifications ${request.request_number} for ${original.business_name}`,
        name: original.business_name,
        email: original.contact_email,
        request_number: request.request_number,
        message: `Modification request for ${requestNumber}\n\n${modifications}`,
      }),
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
