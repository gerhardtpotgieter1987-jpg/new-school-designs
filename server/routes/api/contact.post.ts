import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import nodemailer from "nodemailer";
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

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
  const port = Number(SMTP_PORT);
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD || !SMTP_FROM || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw createError({ statusCode: 503, statusMessage: "Email delivery is not configured yet. Check the server SMTP settings." });
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  });

  try {
    await transporter.verify();
  } catch {
    throw createError({ statusCode: 502, statusMessage: "SMTP connection failed. Check the server's SMTP host, port, and login settings." });
  }

  try {
    await sql`INSERT INTO contact_submissions (name, email, message) VALUES (${name}, ${email}, ${message})`;
  } catch {
    throw createError({ statusCode: 500, statusMessage: "Your enquiry could not be saved to the database." });
  }

  try {
    await transporter.sendMail({
      from: SMTP_FROM,
      to: recipient,
      replyTo: email,
      subject: "New website enquiry",
      text: `Name: ${name}\nEmail: ${email}\n\nProject details:\n${message}`,
    });
  } catch {
    throw createError({ statusCode: 502, statusMessage: "Your enquiry was saved, but the email could not be delivered. Please contact us on WhatsApp." });
  }

  return { ok: true };
});
