import { defineHandler } from "nitro";
import { createError, getRouterParam, setResponseHeader } from "nitro/h3";
import { sql } from "../../../../utils/db";
import { requireAdminAccess } from "../../../../utils/admin-access";

export default defineHandler(async (event) => {
  await requireAdminAccess(event);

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
