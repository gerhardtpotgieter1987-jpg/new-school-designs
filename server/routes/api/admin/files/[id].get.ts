import { defineHandler } from "nitro";
import { createError, getRequestHeader, getRequestURL, getRouterParam, setResponseHeader } from "nitro/h3";
import { sql } from "../../../../utils/db";
import { getSessionFromCookie } from "../../../../utils/session";

export default defineHandler(async (event) => {
  const session = await getSessionFromCookie(
    getRequestHeader(event, "cookie") ?? null,
    getRequestURL(event).protocol === "http:",
  );
  if (!session?.user) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  const adminEmails = ["gerhardtpotgieter1987@gmail.com", ...(process.env.ADMIN_EMAILS ?? "").split(",")]
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  if (!adminEmails.includes(session.user.email.toLowerCase())) {
    throw createError({ statusCode: 403, statusMessage: "Admin access required" });
  }

  const id = Number(getRouterParam(event, "id"));
  if (!Number.isSafeInteger(id) || id < 1) throw createError({ statusCode: 400, statusMessage: "Invalid file." });

  const [file] = await sql`SELECT file_name, content_type, file_data FROM public.customer_project_files WHERE id = ${id} LIMIT 1`;
  if (!file) throw createError({ statusCode: 404, statusMessage: "File not found." });

  setResponseHeader(event, "Content-Type", file.content_type);
  setResponseHeader(event, "Content-Disposition", `attachment; filename="${String(file.file_name).replace(/["\\\r\n]/g, "_")}"`);
  setResponseHeader(event, "X-Content-Type-Options", "nosniff");

  const raw = file.file_data as Uint8Array | string;
  return typeof raw === "string" ? Buffer.from(raw.replace(/^\\x/, ""), "hex") : Buffer.from(raw);
});
