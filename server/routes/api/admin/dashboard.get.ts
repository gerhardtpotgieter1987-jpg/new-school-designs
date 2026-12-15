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

  const dashboardQuery = async <T,>(label: string, query: Promise<T>): Promise<T> => {
    try {
      return await query;
    } catch (error) {
      const details = error instanceof Error ? error.message.replace(/postgres(?:ql)?:\/\/[^\s]+/gi, "[database connection]").slice(0, 240) : "Unknown database error";
      const code = typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" ? ` ${error.code}:` : "";
      console.error(`Admin dashboard ${label} query failed`, error);
      throw createError({ statusCode: 500, statusMessage: `Admin dashboard could not load ${label}.${code} ${details}` });
    }
  };

  let paymentsTableMissing = false;
  const paymentsQuery = sql`SELECT id, customer_email, customer_name, phone, business_name, package_name, amount, currency, payment_status, paid_at, created_at FROM public.admin_payments ORDER BY created_at DESC LIMIT 100`.catch((error) => {
    const code = typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" ? error.code : "";
    if (code === "42P01" || (error instanceof Error && error.message.includes('relation "public.admin_payments" does not exist'))) {
      paymentsTableMissing = true;
      return [];
    }
    throw error;
  });

  const [payments, leads, requests] = await Promise.all([
    dashboardQuery("payments", paymentsQuery),
    dashboardQuery("contact submissions", sql`SELECT id, name, email, message, created_at FROM public.contact_submissions ORDER BY created_at DESC LIMIT 100`),
    dashboardQuery("project requests", sql`SELECT request_number, user_id, business_name, contact_email, status, submitted_at, due_at, notification_sent FROM public.customer_requests ORDER BY submitted_at DESC LIMIT 100`),
  ]);

  return { admin: { name: session.user.name, email: session.user.email }, payments, leads, requests, warnings: paymentsTableMissing ? ["Payment records are unavailable because the live Neon branch does not have the admin_payments table."] : [] };
});
