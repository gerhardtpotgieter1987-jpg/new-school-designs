import { defineHandler } from "nitro";
import { createError, getRouterParam } from "nitro/h3";
import { sql } from "../../../../utils/db";
import { requireAdminAccess } from "../../../../utils/admin-access";

export default defineHandler(async (event) => {
  await requireAdminAccess(event);

  const requestNumber = getRouterParam(event, "requestNumber");
  if (!requestNumber) throw createError({ statusCode: 400, statusMessage: "Request number is required." });

  const [request] = await sql`SELECT id, request_number, user_id, business_name, contact_email, status, submitted_at, due_at, notification_sent, request_details FROM public.customer_requests WHERE request_number = ${requestNumber} LIMIT 1`;
  if (!request) throw createError({ statusCode: 404, statusMessage: "Request not found." });

  const files = await sql`SELECT id, file_name, content_type, created_at FROM public.customer_project_files WHERE user_id = ${request.user_id} ORDER BY created_at DESC`;

  return { request, files };
});
