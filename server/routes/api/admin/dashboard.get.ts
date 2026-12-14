import { defineHandler } from "nitro";
import { createError, getRequestHeader, getRequestURL } from "nitro/h3";
import { sql } from "../../../utils/db";
import { getSessionFromCookie } from "../../../utils/session";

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

  const [payments, leads, requests] = await Promise.all([
    sql`SELECT id, customer_email, customer_name, phone, business_name, package_name, amount, currency, payment_status, paid_at, created_at FROM public.admin_payments ORDER BY created_at DESC LIMIT 100`,
    sql`SELECT id, name, email, message, created_at FROM public.contact_submissions ORDER BY created_at DESC LIMIT 100`,
    sql`SELECT request_number, user_id, business_name, contact_email, status, submitted_at, due_at, notification_sent FROM public.customer_requests ORDER BY submitted_at DESC LIMIT 100`,
  ]);

  return { admin: { name: session.user.name, email: session.user.email }, payments, leads, requests };
});
