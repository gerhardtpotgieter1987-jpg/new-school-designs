import { defineHandler } from "nitro";
import { createError, getRouterParam, readBody } from "nitro/h3";
import { sql } from "../../../../utils/db";

const limits = { businessName: 120, websiteDescription: 5000, targetAudience: 1500, styleReferences: 2000, requiredFeatures: 3000, contactEmail: 254, phoneNumber: 30 };

export default defineHandler(async (event) => {
  const userId = event.context.userId as string;
  const requestNumber = getRouterParam(event, "requestNumber");
  if (!requestNumber) throw createError({ statusCode: 400, statusMessage: "Request number is required." });
  const body = await readBody<Record<string, unknown>>(event);
  const [current] = await sql`SELECT request_details FROM public.customer_requests WHERE request_number = ${requestNumber} AND user_id = ${userId} LIMIT 1`;
  if (!current) throw createError({ statusCode: 404, statusMessage: "Request not found." });

  const previous = typeof current.request_details === "object" && current.request_details !== null ? current.request_details as Record<string, unknown> : {};
  const details = {
    ...previous,
    businessName: typeof body?.businessName === "string" ? body.businessName.trim() : "",
    websiteDescription: typeof body?.websiteDescription === "string" ? body.websiteDescription.trim() : "",
    targetAudience: typeof body?.targetAudience === "string" ? body.targetAudience.trim() : "",
    phoneNumber: typeof body?.phoneNumber === "string" ? body.phoneNumber.trim() : "",
    pages: typeof body?.pagesNeeded === "string" ? JSON.parse(body.pagesNeeded) : [],
    styleReferences: typeof body?.styleReferences === "string" ? body.styleReferences.trim() : "",
    requiredFeatures: typeof body?.requiredFeatures === "string" ? body.requiredFeatures.trim() : "",
  };
  for (const [key, limit] of Object.entries(limits)) {
    const value = key === "contactEmail" ? (typeof body?.contactEmail === "string" ? body.contactEmail.trim() : "") : details[key as keyof typeof details];
    if (typeof value !== "string" || value.length > limit) throw createError({ statusCode: 400, statusMessage: "One or more fields are invalid or too long." });
    if (key === "contactEmail") details.contactEmail = value;
  }
  if (!details.businessName || !details.websiteDescription || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.contactEmail)) {
    throw createError({ statusCode: 400, statusMessage: "Business name, website description, and a valid contact email are required." });
  }
  const changes = Array.isArray(previous.customerChanges) ? previous.customerChanges : [];
  details.customerChanges = [...changes, { at: new Date().toISOString(), notice: "Customer updated this request form." }];
  await sql`UPDATE public.customer_requests SET business_name = ${details.businessName}, contact_email = ${details.contactEmail}, request_details = ${JSON.stringify(details)}, notification_sent = false WHERE request_number = ${requestNumber} AND user_id = ${userId}`;
  return { requestNumber };
});
