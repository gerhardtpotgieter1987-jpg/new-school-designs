import { defineHandler } from "nitro";
import { createError, getRequestURL, readBody } from "nitro/h3";

const packages: Record<string, number> = {
  Starter: 799,
  Growth: 1499,
  Pro: 1999,
};

export default defineHandler(async (event) => {
  const { PAYSTACK_SECRET_KEY, PAYSTACK_MAINTENANCE_PLAN_CODE } = process.env;
  if (!PAYSTACK_SECRET_KEY) {
    throw createError({ statusCode: 503, statusMessage: "Payments are not configured yet. Please contact us to arrange payment." });
  }

  const body = await readBody<{ email?: unknown; name?: unknown; phone?: unknown; businessName?: unknown; packageName?: unknown; amount?: unknown; subscription?: unknown }>(event);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const businessName = typeof body?.businessName === "string" ? body.businessName.trim() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name || name.length > 120 || !phone || phone.length > 30 || !businessName || businessName.length > 120) {
    throw createError({ statusCode: 400, statusMessage: "Enter your name, valid email, phone number, and business name to continue." });
  }

  const isMaintenanceSubscription = body?.subscription === "maintenance";
  if (isMaintenanceSubscription && !PAYSTACK_MAINTENANCE_PLAN_CODE) {
    throw createError({ statusCode: 503, statusMessage: "The monthly maintenance plan is not configured yet. Please contact us to arrange payment." });
  }

  let amount = 0;
  if (!isMaintenanceSubscription && typeof body?.packageName === "string" && packages[body.packageName]) {
    amount = packages[body.packageName];
  } else if (!isMaintenanceSubscription && body?.packageName === undefined && typeof body?.amount === "number" && Number.isFinite(body.amount) && body.amount >= 10 && body.amount <= 200000 && Math.round(body.amount * 100) === body.amount * 100) {
    amount = body.amount;
  } else if (!isMaintenanceSubscription) {
    throw createError({ statusCode: 400, statusMessage: "Choose a valid package or enter a custom amount between R10 and R200,000." });
  }

  const callbackUrl = `${getRequestURL(event).origin}/api/paystack/callback`;
  const customerDetails = { email, name, phone };
  const transaction = isMaintenanceSubscription
    ? {
        ...customerDetails,
        plan: PAYSTACK_MAINTENANCE_PLAN_CODE,
        callback_url: callbackUrl,
        metadata: { package: "Monthly maintenance", business_name: businessName },
      }
    : {
        ...customerDetails,
        amount: Math.round(amount * 100),
        currency: "ZAR",
        callback_url: callbackUrl,
        metadata: { package: typeof body?.packageName === "string" ? body.packageName : "Custom amount", business_name: businessName },
      };

  try {
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(transaction),
    });
    const result = await response.json();
    if (!response.ok || !result.status || typeof result.data?.authorization_url !== "string") {
      throw new Error("Paystack initialization failed");
    }
    return { authorization_url: result.data.authorization_url };
  } catch {
    throw createError({ statusCode: 502, statusMessage: "We couldn’t start checkout. Please try again or contact us on WhatsApp." });
  }
});
