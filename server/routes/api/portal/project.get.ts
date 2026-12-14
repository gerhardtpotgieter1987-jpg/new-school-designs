import { defineHandler } from "nitro";
import { sql } from "../../../utils/db";

export default defineHandler(async (event) => {
  const userId = event.context.userId as string;
  const [projects, files] = await Promise.all([
    sql`SELECT business_name, website_description, target_audience, pages_needed, style_references, required_features, contact_email, updated_at FROM public.customer_projects WHERE user_id = ${userId} LIMIT 1`,
    sql`SELECT id, file_name, content_type, created_at FROM public.customer_project_files WHERE user_id = ${userId} ORDER BY created_at DESC`,
  ]);
  return { project: projects[0] ?? null, files };
});
