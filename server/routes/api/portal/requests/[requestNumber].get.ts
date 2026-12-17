import { defineHandler } from "nitro";
import { createError, getRouterParam } from "nitro/h3";
import { sql } from "../../../../utils/db";

export default defineHandler(async (event) => {
  const userId = event.context.userId as string;
  const requestNumber = getRouterParam(event, "requestNumber");
  if (!requestNumber) throw createError({ statusCode: 400, statusMessage: "Request number is required." });
  const [request] = await sql`SELECT request_number, business_name, contact_email, request_details FROM public.customer_requests WHERE request_number = ${requestNumber} AND user_id = ${userId} LIMIT 1`;
  if (!request) throw createError({ statusCode: 404, statusMessage: "Request not found." });
  return { request };
});
