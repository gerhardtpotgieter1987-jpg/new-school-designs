import { defineHandler } from "nitro";
import { createError, getRequestHeaders, readBody } from "nitro/h3";

const windows = new Map<string, { count: number; startedAt: number }>();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function limited(key: string) {
  const now = Date.now();
  const current = windows.get(key);
  if (!current || now - current.startedAt > 60_000) {
    windows.set(key, { count: 1, startedAt: now });
    return false;
  }
  current.count++;
  return current.count > 5;
}

export default defineHandler(async (event) => {
  const headers = getRequestHeaders(event);
  const forwarded = headers["x-forwarded-for"]?.split(",")[0]?.trim() ?? "unknown";
  if (limited(forwarded)) throw createError({ statusCode: 429, statusMessage: "Too many submissions. Please try again shortly." });

  const body = await readBody<Record<string, unknown>>(event);
  const accessKey = process.env.SPLITFORMS_ACCESS_KEY;
  if (!accessKey) throw createError({ statusCode: 503, statusMessage: "Form submissions are temporarily unavailable." });

  let submission: Record<string, string>;
  if (body?.type === "contact") {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!name || name.length > 120 || !emailPattern.test(email) || email.length > 254 || !message || message.length > 3000) {
      throw createError({ statusCode: 400, statusMessage: "Please provide a name, valid email, and message." });
    }
    submission = { subject: "New contact form submission", name, email, message };
  } else if (body?.type === "signup") {
    const signup = body.signup as Record<string, unknown> | undefined;
    const name = typeof signup?.name === "string" ? signup.name.trim() : "";
    const email = typeof signup?.email === "string" ? signup.email.trim() : "";
    const phone = typeof signup?.phone === "string" ? signup.phone.trim() : "";
    const businessName = typeof signup?.businessName === "string" ? signup.businessName.trim() : "";
    const packageName = typeof signup?.package === "string" ? signup.package.trim() : "";
    const paymentType = typeof signup?.paymentType === "string" ? signup.paymentType.trim() : "";
    if (!name || name.length > 120 || !emailPattern.test(email) || email.length > 254 || phone.length > 30 || !businessName || businessName.length > 120 || packageName.length > 120 || paymentType.length > 120) {
      throw createError({ statusCode: 400, statusMessage: "Signup details are invalid." });
    }
    submission = { subject: `New signup: ${packageName}`, name, email, phone, business_name: businessName, package: packageName, payment_type: paymentType };
  } else {
    throw createError({ statusCode: 400, statusMessage: "Invalid form submission." });
  }

  const response = await fetch("https://splitforms.com/api/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ ...submission, access_key: accessKey }),
  });
  const result = await response.json() as { success?: boolean };
  if (!response.ok || result.success !== true) throw createError({ statusCode: 502, statusMessage: "Form submission could not be delivered." });
  return { success: true };
});
