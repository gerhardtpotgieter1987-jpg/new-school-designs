import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import { sql } from "../../../utils/db";
import { isOwnerEmail, requireOwner } from "../../../utils/admin-access";

type CreateStaffBody = {
  name?: string;
  email?: string;
  password?: string;
};

const NEON_AUTH_BASE_URL = process.env.NEON_AUTH_BASE_URL;

export default defineHandler(async (event) => {
  const access = await requireOwner(event);
  const body = await readBody<CreateStaffBody>(event);

  const name = (body?.name ?? "").trim();
  const email = (body?.email ?? "").trim().toLowerCase();
  const password = body?.password ?? "";

  if (!name) throw createError({ statusCode: 400, statusMessage: "Name is required." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError({ statusCode: 400, statusMessage: "A valid email address is required." });
  }
  if (password.length < 8) {
    throw createError({ statusCode: 400, statusMessage: "Password must be at least 8 characters." });
  }
  if (isOwnerEmail(email)) {
    throw createError({ statusCode: 400, statusMessage: "That email already has owner admin access." });
  }

  const [existing] = await sql`
    SELECT id FROM public.admin_staff WHERE lower(email) = ${email} LIMIT 1
  `;
  if (existing) {
    throw createError({ statusCode: 409, statusMessage: "That email already has staff admin access." });
  }

  if (!NEON_AUTH_BASE_URL) {
    throw createError({ statusCode: 503, statusMessage: "Auth service is not configured." });
  }

  // Create the Neon Auth account server-side. The staff member then signs
  // in at /admin/sign-in with this email/password — there is no public
  // sign-up page for them to use.
  const signUpResponse = await fetch(`${NEON_AUTH_BASE_URL}/sign-up/email`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });

  const signUpResult = (await signUpResponse.json().catch(() => ({}))) as {
    user?: { id?: string; email?: string };
    message?: string;
    statusMessage?: string;
  };

  if (!signUpResponse.ok) {
    const message =
      typeof signUpResult.statusMessage === "string"
        ? signUpResult.statusMessage
        : typeof signUpResult.message === "string"
          ? signUpResult.message
          : "Could not create the staff account.";
    throw createError({ statusCode: 502, statusMessage: message });
  }

  const userId = signUpResult.user?.id ?? "";

  const [staff] = await sql`
    INSERT INTO public.admin_staff (user_id, email, name, created_by_email)
    VALUES (${userId}, ${email}, ${name}, ${access.session.user.email})
    ON CONFLICT (email) DO UPDATE SET
      user_id = EXCLUDED.user_id,
      name = EXCLUDED.name
    RETURNING id, user_id, email, name, created_by_email, created_at
  `;

  return { staff };
});
