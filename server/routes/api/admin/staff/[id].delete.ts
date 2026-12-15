import { defineHandler } from "nitro";
import { createError, getRouterParam } from "nitro/h3";
import { sql } from "../../../../utils/db";
import { requireOwner } from "../../../../utils/admin-access";

export default defineHandler(async (event) => {
  await requireOwner(event);

  const id = Number(getRouterParam(event, "id"));
  if (!Number.isSafeInteger(id) || id < 1) {
    throw createError({ statusCode: 400, statusMessage: "Invalid staff member." });
  }

  const [removed] = await sql`
    DELETE FROM public.admin_staff WHERE id = ${id}
    RETURNING id, email
  `;
  if (!removed) {
    throw createError({ statusCode: 404, statusMessage: "Staff member not found." });
  }

  return { ok: true, removed };
});
