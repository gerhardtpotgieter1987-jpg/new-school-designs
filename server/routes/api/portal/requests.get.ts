import { defineHandler } from "nitro";
import { sql } from "../../../utils/db";

export default defineHandler(async (event) => {
  const userId = event.context.userId as string;
  const requests = await sql`SELECT request_number, business_name, contact_email, status, submitted_at, due_at, notification_sent FROM public.customer_requests WHERE user_id = ${userId} ORDER BY submitted_at DESC`;
  return { requests };
});
