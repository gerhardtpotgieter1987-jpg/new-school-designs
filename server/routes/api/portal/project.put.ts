import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import { sql } from "../../../utils/db";

export default defineHandler(async (event) => {
  const userId = event.context.userId as string;
  const body = await readBody<Record<string, unknown>>(event);

  const fields = [
    "businessName",
    "websiteDescription",
    "targetAudience",
    "styleReferences",
    "requiredFeatures",
    "contactEmail",
  ] as const;
  const values = fields.map(
    (field) => (typeof body?.[field] === "string" ? (body[field] as string).trim() : ""),
  );
  const limits = [120, 5000, 1500, 2000, 3000, 254];
  if (values.some((value, index) => value.length > limits[index])) {
    throw createError({ statusCode: 400, statusMessage: "One or more fields exceed the allowed length." });
  }

  const [businessName, websiteDescription, targetAudience, styleReferences, requiredFeatures, contactEmail] = values;
  if (!businessName || !websiteDescription || (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))) {
    throw createError({ statusCode: 400, statusMessage: "Business name and website description are required; enter a valid contact email." });
  }

  // Pages are stored as a JSON array in the pages_needed column.
  // Each page: { title: string, sections: { title: string }[] }
  let pagesJson = "[]";
  if (body?.pages !== undefined) {
    try {
      pagesJson = JSON.stringify(body.pages);
    } catch {
      throw createError({ statusCode: 400, statusMessage: "Pages must be a valid JSON array." });
    }
  }

  const [project] = await sql`INSERT INTO public.customer_projects (user_id, business_name, website_description, target_audience, pages_needed, style_references, required_features, contact_email, updated_at) VALUES (${userId}, ${businessName}, ${websiteDescription}, ${targetAudience}, ${pagesJson}, ${styleReferences}, ${requiredFeatures}, ${contactEmail}, now()) ON CONFLICT (user_id) DO UPDATE SET business_name = EXCLUDED.business_name, website_description = EXCLUDED.website_description, target_audience = EXCLUDED.target_audience, pages_needed = EXCLUDED.pages_needed, style_references = EXCLUDED.style_references, required_features = EXCLUDED.required_features, contact_email = EXCLUDED.contact_email, updated_at = now() RETURNING business_name, website_description, target_audience, pages_needed, style_references, required_features, contact_email, updated_at`;
  return { project };
});
