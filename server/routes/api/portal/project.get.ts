import { defineHandler } from "nitro";
import { sql } from "../../../utils/db";

const PAGE_LIMITS: Record<string, number> = {
  Starter: 1,
  Growth: 3,
  Pro: 5,
};

export default defineHandler(async (event) => {
  const userId = event.context.userId as string;
  const userEmail = event.context.userEmail as string | undefined;

  const [projects, files, payments] = await Promise.all([
    sql`SELECT business_name, website_description, target_audience, pages_needed, style_references, required_features, contact_email, updated_at FROM public.customer_projects WHERE user_id = ${userId} LIMIT 1`,
    sql`SELECT id, file_name, content_type, created_at FROM public.customer_project_files WHERE user_id = ${userId} ORDER BY created_at DESC`,
    userEmail
      ? sql`SELECT package_name FROM public.admin_payments WHERE customer_email = ${userEmail} AND payment_status = 'paid' ORDER BY paid_at DESC NULLS LAST, created_at DESC LIMIT 1`
      : sql`SELECT NULL::text AS package_name WHERE FALSE`,
  ]);

  const project = projects[0] ?? null;
  const packageName =
    typeof project?.contact_email === "string" && project.contact_email.length > 0
      ? (payments[0]?.package_name as string | undefined)
      : undefined;
  // Testing override: give this email the Pro tier (5 pages)
  const testOverrideEmail = "gerhardtpotgieter1987@gmail.com";
  const effectivePackageName =
    userEmail === testOverrideEmail ? "Pro" : packageName;
  const pageLimit = effectivePackageName ? PAGE_LIMITS[effectivePackageName] : 1;

  return {
    project,
    files,
    packageName,
    pageLimit,
  };
});
