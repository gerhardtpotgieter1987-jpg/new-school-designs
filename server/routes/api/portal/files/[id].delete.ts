import { defineHandler } from "nitro";
import { createError, getRouterParam } from "nitro/h3";
import { sql } from "../../../../utils/db";

export default defineHandler(async (event) => {
  const userId = event.context.userId as string;
  const id = Number(getRouterParam(event, "id"));
  if (!Number.isSafeInteger(id) || id < 1) {
    throw createError({ statusCode: 400, statusMessage: "Invalid file." });
  }
  const deleted = await sql`DELETE FROM public.customer_project_files WHERE id = ${id} AND user_id = ${userId} RETURNING id`;
  if (!deleted.length) throw createError({ statusCode: 404, statusMessage: "File not found." });
  return { success: true };
});
