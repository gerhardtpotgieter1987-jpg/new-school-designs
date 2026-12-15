import { createError, getRequestHeader, getRequestURL } from "nitro/h3";
import type { H3Event } from "nitro/h3";
import { sql } from "./db";
import { getSessionFromCookie, type Session } from "./session";

export type AdminAccess = {
  session: NonNullable<Session>;
  role: "owner" | "staff";
  isOwner: boolean;
  isStaff: boolean;
};

function ownerEmails(): string[] {
  return ["gerhardtpotgieter1987@gmail.com", ...(process.env.ADMIN_EMAILS ?? "").split(",")]
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isOwnerEmail(email: string): boolean {
  return ownerEmails().includes(email.trim().toLowerCase());
}

async function getSession(event: H3Event): Promise<NonNullable<Session>> {
  const session = await getSessionFromCookie(
    getRequestHeader(event, "cookie") ?? null,
    getRequestURL(event).protocol === "http:",
  );
  if (!session?.user) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }
  return session;
}

/**
 * Owner = hardcoded/env allowlist. Full access including financial data
 * and team management.
 */
export async function requireOwner(event: H3Event): Promise<AdminAccess> {
  const session = await getSession(event);
  if (!isOwnerEmail(session.user.email)) {
    throw createError({ statusCode: 403, statusMessage: "Owner admin access required" });
  }
  return { session, role: "owner", isOwner: true, isStaff: false };
}

/**
 * Staff = owner OR a row in admin_staff. Staff can use /admin for
 * requests, files and enquiries, but never receive financial data.
 */
export async function requireAdminAccess(event: H3Event): Promise<AdminAccess> {
  const session = await getSession(event);
  if (isOwnerEmail(session.user.email)) {
    return { session, role: "owner", isOwner: true, isStaff: false };
  }

  const [staff] = await sql`
    SELECT id FROM public.admin_staff
    WHERE lower(email) = lower(${session.user.email}) OR user_id = ${session.user.id}
    LIMIT 1
  `;
  if (!staff) {
    throw createError({ statusCode: 403, statusMessage: "Admin access required" });
  }
  return { session, role: "staff", isOwner: false, isStaff: true };
}
