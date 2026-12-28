import { defineHandler } from "nitro";
import { createError, getRequestURL, readBody } from "nitro/h3";
import { requireAdmin } from "../../../utils/admin";

export default defineHandler(async (event) => {
  await requireAdmin(event);
  const { PAYSTACK_SECRET_KEY, PAYSTACK_MAINTENANCE_PLAN_CODE } = process.env;
  if (!PAYSTACK_SECRET_KEY || !PAYSTACK_MAINTENANCE_PLAN_CODE) {
    throw createError({ statusCode: 503, statusMessage: "Paystack recurring billing is not configured on the server." });
  }

  const body = await readBody<{ email?: unknown; name?: unknown; phone?: unknown; businessName?: unknown }>(event);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const businessName = typeof body?.businessName === "string" ? body.businessName.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !name || name.length > 120 || !phone || phone.length > 30 || !businessName || businessName.length > 120) {
    throw createError({ statusCode: 400, statusMessage: "Enter a valid customer email, name, phone number, and business name." });
  }

  let response: Response;
  let result: { status?: boolean; message?: string; data?: { authorization_url?: string; reference?: string } };
  try {
    response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        name,
        phone,
        plan: PAYSTACK_MAINTENANCE_PLAN_CODE,
        callback_url: `${getRequestURL(event).origin}/api/paystack/callback`,
        metadata: { package: "Hosting and maintenance renewal", business_name: businessName, generated_by_admin: true },
      }),
    });
    result = await response.json();
  } catch {
    throw createError({ statusCode: 502, statusMessage: "Could not connect to Paystack. Please try again shortly." });
  }

  if (!response.ok || !result.status || typeof result.data?.authorization_url !== "string") {
    const message = typeof result.message === "string" ? result.message.slice(0, 180) : "Please check the Paystack account and try again.";
    throw createError({ statusCode: 502, statusMessage: `Paystack could not create the recurring payment link: ${message}` });
  }

  return { authorizationUrl: result.data.authorization_url, reference: result.data.reference ?? null };
});
