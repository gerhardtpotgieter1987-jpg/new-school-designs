import { createError, getRequestHeader, getRequestURL } from "nitro/h3";
import type { H3Event } from "nitro/h3";
import { getSessionFromCookie } from "./session";

export async function requireAdmin(event: H3Event) {
  const session = await getSessionFromCookie(
    getRequestHeader(event, "cookie") ?? null,
    getRequestURL(event).protocol === "http:",
  );
  if (!session?.user) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  if (!adminEmails.includes(session.user.email.toLowerCase())) {
    throw createError({ statusCode: 403, statusMessage: "Admin access required" });
  }

  return session;
}
