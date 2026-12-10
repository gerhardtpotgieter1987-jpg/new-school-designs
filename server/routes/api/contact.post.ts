import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import { sql } from "../../utils/db";

const recipient = "gerhardtpotgieter1987@gmail.com";

export default defineHandler(async (event) => {
  const body = await readBody<{ name?: unknown; email?: unknown; message?: unknown }>(event);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";

  if (!name || name.length > 120 || !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message || message.length > 5000) {
    throw createError({ statusCode: 400, statusMessage: "Please provide a valid name, email, and message." });
  }

  const { RESEND_API_KEY, RESEND_FROM } = process.env;
  if (!RESEND_API_KEY || !RESEND_FROM) {
    throw createError({ statusCode: 503, statusMessage: "Email delivery is not configured. Set RESEND_API_KEY and a verified RESEND_FROM address on the server." });
  }

  try {
    await sql`INSERT INTO contact_submissions (name, email, message) VALUES (${name}, ${email}, ${message})`;
  } catch {
    throw createError({ statusCode: 500, statusMessage: "Your enquiry could not be saved to the database. Please try again later." });
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: RESEND_FROM,
        to: [recipient],
        reply_to: email,
        subject: "New website enquiry",
        text: `Name: ${name}\nEmail: ${email}\n\nProject details:\n${message}`,
      }),
    });

    if (!response.ok) {
      throw new Error("Resend rejected the email request");
    }
  } catch {
    throw createError({ statusCode: 502, statusMessage: "Your enquiry was saved, but the email could not be delivered. Please try again or contact us on WhatsApp." });
  }

  return { ok: true };
});
