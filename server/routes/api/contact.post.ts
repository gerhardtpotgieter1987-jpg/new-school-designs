import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import { sendResendEmail } from "../../utils/resend";

export default defineHandler(async (event) => {
  const body = await readBody<{ name?: unknown; email?: unknown; message?: unknown }>(event);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const to = process.env.CONTACT_EMAIL;
  if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !message || message.length > 5000) {
    throw createError({ statusCode: 400, statusMessage: "Please enter your name, a valid email, and a message under 5,000 characters." });
  }
  if (!to) throw createError({ statusCode: 503, statusMessage: "Contact email is not configured." });
  try {
    await sendResendEmail(to, `New website enquiry from ${name}`, `Name: ${name}\nEmail: ${email}\n\n${message}`);
  } catch {
    throw createError({ statusCode: 502, statusMessage: "We couldn’t send your enquiry. Please try again shortly." });
  }
  return { success: true };
});
