import { parseInquiry } from "./inquiry";
import { APEX, WWW, canonicalRedirect } from "./routing";

interface EmailBinding {
  send(message: { from: { email: string; name: string }; to: string; subject: string; text: string; replyTo?: string }): Promise<unknown>;
}

export interface Env {
  ASSETS: Fetcher;
  EMAIL: EmailBinding;
  INQUIRY_TO: string;
  INQUIRY_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

const PHONE = "(817) 984-3311";
const SECURITY_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
};

function finish(url: URL, response: Response): Response {
  const res = new Response(response.body, response);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.headers.set(name, value);
  // Only the real domain may be indexed. The bare domain only redirects.
  if (url.hostname !== WWW && url.hostname !== APEX) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

const reply = (status: number, ok: boolean, message?: string) =>
  Response.json({ ok, message }, { status, headers: { "Cache-Control": "no-store" } });

async function inquiry(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
  if (request.headers.get("Origin") !== url.origin) return reply(403, false);
  const { success } = await env.INQUIRY_LIMIT.limit({ key: request.headers.get("CF-Connecting-IP") ?? "unknown" });
  if (!success) return reply(429, false, `Too many requests just now. Please wait a minute, or call ${PHONE}.`);

  const body = await request.text();
  if (body.length > 20_000) return reply(413, false, "That message is too long. Please shorten your notes.");
  const parsed = parseInquiry(new URLSearchParams(body));
  if (parsed.kind === "spam") return reply(200, true);
  if (parsed.kind === "invalid") return reply(400, false, parsed.message);

  const preview = url.hostname !== WWW;
  try {
    await env.EMAIL.send({
      from: { email: "noreply@singlestopmarketing.com", name: "C & J website" },
      to: env.INQUIRY_TO,
      subject: preview ? `[Test] ${parsed.subject}` : parsed.subject,
      text: parsed.text,
      ...(parsed.replyTo ? { replyTo: parsed.replyTo } : {}),
    });
  } catch (error) {
    // Log the reason only, never the visitor's details.
    console.error("inquiry email failed", (error as { code?: string })?.code ?? "unknown");
    return reply(502, false, `We could not send your request. Please try again, or call ${PHONE}.`);
  }
  return reply(200, true);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/inquiry") return finish(url, await inquiry(request, env, url));
    if (request.method !== "GET" && request.method !== "HEAD") {
      return finish(url, new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } }));
    }
    const target = canonicalRedirect(request.url);
    if (target) return finish(url, new Response(null, { status: 301, headers: { Location: target } }));
    if (url.pathname === "/robots.txt") {
      const live = url.hostname === WWW;
      const text = live ? `User-agent: *\nAllow: /\n\nSitemap: https://${WWW}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n";
      return finish(url, new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } }));
    }
    return finish(url, await env.ASSETS.fetch(request));
  },
} satisfies ExportedHandler<Env>;
