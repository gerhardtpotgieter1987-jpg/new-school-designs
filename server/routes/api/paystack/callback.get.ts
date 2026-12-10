import { defineHandler } from "nitro";
import { getQuery, getRequestURL, sendRedirect } from "nitro/h3";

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
      if (response.ok && result.status && result.data?.status === "success") {
        paymentStatus = "success";
      }
    } catch {
      paymentStatus = "failed";
    }
  }

  return sendRedirect(event, `${getRequestURL(event).origin}/?payment=${paymentStatus}`, 303);
});
