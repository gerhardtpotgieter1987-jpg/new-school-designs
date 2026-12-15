import { defineHandler } from "nitro";
import { createError, getRequestHeader, getRequestURL, getRouterParam } from "nitro/h3";
import { sql } from "../../../../utils/db";
import { getSessionFromCookie } from "../../../../utils/session";

export default defineHandler(async (event) => {
  const session = await getSessionFromCookie(
    getRequestHeader(event, "cookie") ?? null,
    getRequestURL(event).protocol === "http:",
  );
  if (!session?.user) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  const adminEmails = ["gerhardtpotgieter1987@gmail.com", ...(process.env.ADMIN_EMAILS ?? "").split(",")]
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  if (!adminEmails.includes(session.user.email.toLowerCase())) {
    throw createError({ statusCode: 403, statusMessage: "Admin access required" });
  }

  const requestNumber = getRouterParam(event, "requestNumber");
  if (!requestNumber) throw createError({ statusCode: 400, statusMessage: "Request number is required." });

  const [request] = await sql`SELECT id, request_number, user_id, business_name, contact_email, status, submitted_at, due_at, notification_sent, request_details FROM public.customer_requests WHERE request_number = ${requestNumber} LIMIT 1`;
  if (!request) throw createError({ statusCode: 404, statusMessage: "Request not found." });

  const files = await sql`SELECT id, file_name, content_type, file_size, created_at FROM public.customer_project_files WHERE user_id = ${request.user_id} ORDER BY created_at DESC`;

  return { request, files };
});
