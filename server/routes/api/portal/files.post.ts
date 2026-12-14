import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import { sql } from "../../../utils/db";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"]);

export default defineHandler(async (event) => {
  const userId = event.context.userId as string;
  const body = await readBody<{ name?: unknown; type?: unknown; data?: unknown }>(event);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 180) : "";
  const type = typeof body?.type === "string" ? body.type : "";
  const encoded = typeof body?.data === "string" ? body.data : "";
  if (!name || !allowedTypes.has(type) || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
    throw createError({ statusCode: 400, statusMessage: "Upload a JPG, PNG, WebP, GIF, or PDF file." });
  }
  const data = Buffer.from(encoded, "base64");
  if (data.length === 0 || data.length > 5 * 1024 * 1024) {
    throw createError({ statusCode: 413, statusMessage: "Each upload must be smaller than 5 MB." });
  }
  const existing = await sql`SELECT count(*)::int AS count FROM public.customer_project_files WHERE user_id = ${userId}`;
  if (Number(existing[0]?.count ?? 0) >= 20) {
    throw createError({ statusCode: 400, statusMessage: "You can upload up to 20 files." });
  }
  const bytea = `\\x${data.toString("hex")}`;
  const [file] = await sql`INSERT INTO public.customer_project_files (user_id, file_name, content_type, file_data) VALUES (${userId}, ${name}, ${type}, ${bytea}) RETURNING id, file_name, content_type, created_at`;
  return { file };
});
