import { defineHandler } from "nitro";
import { getQuery, getRequestURL, sendRedirect } from "nitro/h3";
import { sql } from "../../../utils/db";

export default defineHandler(async (event) => {
  const reference = getQuery(event).reference;
  const { PAYSTACK_SECRET_KEY } = process.env;
  let paymentStatus = "failed";

  if (PAYSTACK_SECRET_KEY && typeof reference === "string" && reference.length <= 100) {
    try {
      const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` },
      });
      const result = await response.json();
      const data = result?.data;
      if (response.ok && result.status && data && typeof data.status === "string") {
        const metadata = data.metadata ?? {};
        const amount = Number(data.amount) / 100;
        if (typeof data.reference === "string" && typeof data.customer?.email === "string" && Number.isFinite(amount)) {
          if (data.status === "success") {
            paymentStatus = "success";
            await sql`INSERT INTO public.admin_payments (paystack_reference, customer_email, customer_name, phone, business_name, package_name, amount, currency, payment_status, paid_at) VALUES (${data.reference}, ${data.customer.email}, ${typeof data.customer?.first_name === "string" ? data.customer.first_name : "Customer"}, ${typeof data.customer?.phone === "string" ? data.customer.phone : null}, ${typeof metadata.business_name === "string" ? metadata.business_name : null}, ${typeof metadata.package === "string" ? metadata.package : "Payment"}, ${amount}, ${typeof data.currency === "string" ? data.currency : "ZAR"}, 'success', ${typeof data.paid_at === "string" ? data.paid_at : new Date().toISOString()}) ON CONFLICT (paystack_reference) DO NOTHING`;
          } else if (data.status === "failed" || data.status === "abandoned") {
            await sql`INSERT INTO public.admin_payments (paystack_reference, customer_email, customer_name, phone, business_name, package_name, amount, currency, payment_status) VALUES (${data.reference}, ${data.customer.email}, ${typeof data.customer?.first_name === "string" ? data.customer.first_name : "Customer"}, ${typeof data.customer?.phone === "string" ? data.customer.phone : null}, ${typeof metadata.business_name === "string" ? metadata.business_name : null}, ${typeof metadata.package === "string" ? metadata.package : "Payment"}, ${amount}, ${typeof data.currency === "string" ? data.currency : "ZAR"}, ${data.status}) ON CONFLICT (paystack_reference) DO NOTHING`;
          }
        }
      }
    } catch {
      paymentStatus = "failed";
    }
  }

  return sendRedirect(event, `${getRequestURL(event).origin}/?payment=${paymentStatus}`, 303);
});
