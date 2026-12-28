import { defineHandler } from "nitro";
import { createError } from "nitro/h3";
import { sql } from "../../../utils/db";
import { requireAdmin } from "../../../utils/admin";

export default defineHandler(async (event) => {
  const session = await requireAdmin(event);

  const dashboardQuery = async <T,>(label: string, query: Promise<T>): Promise<T> => {
    try {
      return await query;
    } catch (error) {
      console.error(`Admin dashboard ${label} query failed`, error);
      throw createError({ statusCode: 500, statusMessage: "Admin dashboard could not be loaded. Please try again later." });
    }
  };

  let paymentsTableMissing = false;
  const paymentsQuery = sql`SELECT id, customer_email, customer_name, phone, business_name, package_name, amount, currency, payment_status, paid_at, created_at FROM public.admin_payments WHERE payment_status = 'success' ORDER BY created_at DESC LIMIT 100`.catch((error) => {
    const code = typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" ? error.code : "";
    if (code === "42P01" || (error instanceof Error && error.message.includes('relation "public.admin_payments" does not exist'))) {
      paymentsTableMissing = true;
      return [];
    }
    throw error;
  });
  const failedPaymentsQuery = sql`SELECT id, customer_email, customer_name, phone, business_name, package_name, amount, currency, payment_status, paid_at, created_at FROM public.admin_payments WHERE payment_status IN ('failed', 'abandoned') ORDER BY created_at DESC`.catch((error) => {
    const code = typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" ? error.code : "";
    if (code === "42P01" || (error instanceof Error && error.message.includes('relation "public.admin_payments" does not exist'))) {
      paymentsTableMissing = true;
      return [];
    }
    throw error;
  });

  const [payments, failedPayments, leads, requests] = await Promise.all([
    dashboardQuery("payments", paymentsQuery),
    dashboardQuery("failed payments", failedPaymentsQuery),
    dashboardQuery("contact submissions", sql`SELECT id, name, email, message, created_at FROM public.contact_submissions ORDER BY created_at DESC LIMIT 100`),
    dashboardQuery("project requests", sql`SELECT request_number, user_id, business_name, contact_email, status, submitted_at, due_at, notification_sent, request_details FROM public.customer_requests ORDER BY submitted_at DESC LIMIT 100`),
  ]);

  return { admin: { name: session.user.name, email: session.user.email }, payments, failedPayments, leads, requests, warnings: paymentsTableMissing ? ["Payment records are unavailable because the live Neon branch does not have the admin_payments table."] : [] };
});
