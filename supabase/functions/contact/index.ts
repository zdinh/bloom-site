/**
 * Public contact form → Resend → zack@superbloom.company
 *
 * Secrets (Dashboard → Edge Functions → Secrets, or `supabase secrets set`):
 *   RESEND_API_KEY — same key as bloom-web BLOOM_RESEND_API_KEY
 */

const RESEND_API_URL = "https://api.resend.com/emails";
const EMAIL_FROM = "Bloom <alerts@superbloom.company>";
const CONTACT_TO = "zack@superbloom.company";
const MAX_EMAIL_LEN = 254;
const MAX_NAME_LEN = 200;
const MAX_MESSAGE_LEN = 5000;

const ALLOWED_ORIGINS = new Set([
  "https://site.superbloom.company",
  "https://zdinh.github.io",
  "https://www.superbloom.company",
  "https://superbloom.company",
  "http://localhost:3000",
  "http://localhost:5000",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:5000",
]);

const ALLOWED_REDIRECT_HOSTS = new Set([
  "superbloom.company",
  "www.superbloom.company",
  "site.superbloom.company",
  "zdinh.github.io",
  "localhost",
  "127.0.0.1",
]);

function corsHeaders(req: Request): HeadersInit {
  const origin = req.headers.get("Origin") ?? "";
  // Instagram/Facebook in-app browsers sometimes send Origin: null.
  // This public form uses no cookies, so * is a safe fallback.
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : "*";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "accept, content-type, authorization, apikey, x-client-info",
    Vary: "Origin",
  };
}

function wantsHtml(req: Request): boolean {
  const contentType = (req.headers.get("Content-Type") ?? "").toLowerCase();
  const accept = (req.headers.get("Accept") ?? "").toLowerCase();
  return !contentType.includes("application/json") &&
    !accept.includes("application/json");
}

function safeReturnUrl(raw: string, ok: boolean): string {
  const fallback = new URL("https://superbloom.company/");
  fallback.searchParams.set(ok ? "sent" : "error", "1");
  try {
    const url = new URL(raw);
    if (!ALLOWED_REDIRECT_HOSTS.has(url.hostname)) return fallback.toString();
    if (
      url.hostname === "zdinh.github.io" &&
      !url.pathname.startsWith("/bloom-site")
    ) {
      return fallback.toString();
    }
    const hash = /^#[\w-]+$/.test(url.hash) ? url.hash : "";
    url.search = "";
    url.hash = "";
    url.searchParams.set(ok ? "sent" : "error", "1");
    return `${url.toString()}${hash}`;
  } catch {
    return fallback.toString();
  }
}

function respond(
  req: Request,
  status: number,
  body: Record<string, unknown>,
  payload: Record<string, string> = {},
): Response {
  if (wantsHtml(req) && req.method === "POST") {
    const redirect = safeReturnUrl(
      payload._redirect || req.headers.get("Referer") || "",
      status >= 200 && status < 300,
    );
    return new Response(null, {
      status: 303,
      headers: {
        ...corsHeaders(req),
        Location: redirect,
      },
    });
  }
  return json(req, status, body);
}

function json(req: Request, status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(req),
      "Content-Type": "application/json",
    },
  });
}

function normalizeEmail(raw: unknown): string {
  return String(raw ?? "").trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  if (!email || email.length > MAX_EMAIL_LEN) return false;
  // Practical check; Resend will reject garbage.
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function readPayload(req: Request): Promise<Record<string, string>> {
  const contentType = (req.headers.get("Content-Type") ?? "").toLowerCase();
  if (contentType.includes("application/json")) {
    const data = await req.json();
    const out: Record<string, string> = {};
    if (data && typeof data === "object") {
      for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
        out[k] = String(v ?? "");
      }
    }
    return out;
  }
  const form = await req.formData();
  const out: Record<string, string> = {};
  for (const [k, v] of form.entries()) {
    out[k] = typeof v === "string" ? v : "";
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders(req) });
  }
  if (req.method !== "POST") {
    return json(req, 405, { error: "method_not_allowed" });
  }

  const apiKey = (Deno.env.get("RESEND_API_KEY") ?? "").trim();

  if (!apiKey) {
    console.error("contact: missing RESEND_API_KEY");
    return respond(req, 503, { error: "email_not_configured" });
  }

  let payload: Record<string, string>;
  try {
    payload = await readPayload(req);
  } catch {
    return respond(req, 400, { error: "invalid_body" });
  }

  // Honeypot — bots fill hidden fields; humans leave them empty.
  const gotcha = (payload._gotcha ?? payload.company ?? payload.website ?? "").trim();
  if (gotcha) {
    return respond(req, 200, { ok: true }, payload);
  }

  const email = normalizeEmail(payload.email);
  const name = String(payload.name ?? "").trim();
  const incomingMessage = String(payload.message ?? "").trim();
  const alreadyHasName = incomingMessage.startsWith(`${name}\n`) ||
    incomingMessage.startsWith(`Full name: ${name}`);
  const message = name && !alreadyHasName
    ? `${name}\n\n${incomingMessage}`
    : incomingMessage;

  if (!isValidEmail(email)) {
    return respond(req, 400, { error: "invalid_email" }, payload);
  }
  if (name.length > MAX_NAME_LEN) {
    return respond(req, 400, { error: "name_too_long" }, payload);
  }
  if (!incomingMessage) {
    return respond(req, 400, { error: "message_required" }, payload);
  }
  if (message.length > MAX_MESSAGE_LEN) {
    return respond(req, 400, { error: "message_too_long" }, payload);
  }

  const subject = (payload._subject ?? "Superbloom website contact").trim() ||
    "Superbloom website contact";
  const isLandlab = subject === "LAND/LAB application";

  const text = (
    isLandlab
      ? [
        message,
        "",
        "—",
        "Superbloom Geographics",
        "https://www.superbloom.company/",
      ]
      : [
        "New message from the Superbloom website contact form.",
        "",
        `From: ${email}`,
        "",
        message,
        "",
        "—",
        "Superbloom Geographics",
        "https://www.superbloom.company/",
      ]
  ).join("\n");

  try {
    const res = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [CONTACT_TO],
        reply_to: email,
        subject,
        text,
      }),
    });

    if (!res.ok) {
      const detail = (await res.text()).slice(0, 500);
      console.error("contact: Resend rejected", res.status, detail);
      return respond(req, 502, { error: "send_failed" }, payload);
    }

    return respond(req, 200, { ok: true }, payload);
  } catch (err) {
    console.error("contact: send exception", err);
    return respond(req, 502, { error: "send_failed" }, payload);
  }
});
