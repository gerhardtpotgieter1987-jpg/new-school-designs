import { defineHandler } from "nitro";
import {
  getRequestHeaders,
  getRequestURL,
  readRawBody,
} from "nitro/h3";
import { normalizeAuthCookieHeader } from "../../../utils/session";

const NEON_AUTH_BASE_URL = process.env.NEON_AUTH_BASE_URL;

const FORWARDED_REQUEST_HEADERS = new Set([
  "accept",
  "accept-language",
  "authorization",
  "content-type",
  "cookie",
  "origin",
  "referer",
  "user-agent",
  "x-forwarded-for",
]);

export default defineHandler(async (event) => {
  if (!NEON_AUTH_BASE_URL) {
    return new Response("Auth service not configured", { status: 503 });
  }

  const url = getRequestURL(event);
  const upstreamPath =
    url.pathname.startsWith("/api/auth")
      ? url.pathname.slice("/api/auth".length) || "/"
      : url.pathname;
  const upstreamUrl = `${NEON_AUTH_BASE_URL}${upstreamPath}${url.search}`;

  const forwardedHeaders = new Headers();
  const incomingHeaders = getRequestHeaders(event);

  for (const [key, value] of Object.entries(incomingHeaders)) {
    const headerName = key.toLowerCase();

    if (!value || !FORWARDED_REQUEST_HEADERS.has(headerName)) {
      continue;
    }

    forwardedHeaders.set(headerName, value);
  }

  const cookieHeader = forwardedHeaders.get("cookie");
  if (cookieHeader) {
    const normalizedCookie = normalizeAuthCookieHeader(
      cookieHeader,
      url.protocol === "http:",
    );
    if (normalizedCookie) {
      forwardedHeaders.set("cookie", normalizedCookie);
    } else {
      forwardedHeaders.delete("cookie");
    }
  }

  const isGetOrHead = event.method === "GET" || event.method === "HEAD";
  const body = isGetOrHead ? undefined : await readRawBody(event, false);

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      method: event.method,
      headers: forwardedHeaders,
      body: body as BodyInit | undefined,
      redirect: "manual",
    });
  } catch {
    return new Response("Auth service unavailable", { status: 502 });
  }

  const responseHeaders = new Headers();
  for (const [key, value] of upstream.headers.entries()) {
    if (key.toLowerCase() === "set-cookie") {
      continue;
    }
    responseHeaders.set(key, value);
  }

  const setCookies = upstream.headers.getSetCookie?.() ?? [];
  for (const c of setCookies) {
    let rewritten = c;
    if (url.protocol === "http:") {
      rewritten = rewritten
        .replaceAll("__Secure-", "__Secure_")
        .replaceAll("__Host-", "__Host_")
        .replaceAll("; Secure", "")
        .replaceAll(";Secure", "")
        .replaceAll("; Partitioned", "")
        .replaceAll(";Partitioned", "")
        .replace(/;[ ]*Domain=[^;]*/gi, "")
        .replaceAll("; SameSite=None", "; SameSite=Lax")
        .replaceAll(";SameSite=None", ";SameSite=Lax");
    }
    responseHeaders.append("set-cookie", rewritten);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
});
