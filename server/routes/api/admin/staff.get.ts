import { defineHandler } from "nitro";
import { sql } from "../../../utils/db";
import { requireOwner } from "../../../utils/admin-access";

export default defineHandler(async (event) => {
  await requireOwner(event);

  const staff = await sql`
    SELECT id, user_id, email, name, created_by_email, created_at
    FROM public.admin_staff
    ORDER BY created_at DESC
  `;

  return { staff };
});
