import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseInquiry } from "../worker/inquiry";
import { PAGES, REDIRECTS, canonicalRedirect } from "../worker/routing";

const LIVE = "https://www.cjbuildersoftexas.com";
const page = (path: string) => readFileSync(`public${path}index.html`, "utf8");
const all = ["/", ...PAGES.map((p) => `/${p}/`)];

describe("addresses", () => {
  it("sends every old address to a real page in one hop, from either host", () => {
    for (const [from, to] of Object.entries(REDIRECTS)) {
      expect(existsSync(`public${to}index.html`), to).toBe(true);
      for (const start of [`${LIVE}${from}`, `http://cjbuildersoftexas.com${from}/`]) {
        expect(canonicalRedirect(start)).toBe(LIVE + to);
      }
      expect(canonicalRedirect(LIVE + to)).toBeNull();
    }
  });
  it("keeps the query string and leaves files and unknown addresses alone", () => {
    expect(canonicalRedirect(`${LIVE}/contact?zip=76092`)).toBe(`${LIVE}/contact/?zip=76092`);
    expect(canonicalRedirect(`${LIVE}/sitemap.xml`)).toBeNull();
    expect(canonicalRedirect(`${LIVE}/nope`)).toBeNull();
    expect(canonicalRedirect("https://preview.workers.dev/about/")).toBeNull();
  });
  it("knows every page folder", () => {
    const folders = readdirSync("public", { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== "img").map((d) => d.name);
    expect(folders.sort()).toEqual([...PAGES].sort());
  });
});

describe("pages", () => {
  it("have the right canonical, one H1, no blocker tag and only working links", () => {
    const sitemap = readFileSync("public/sitemap.xml", "utf8");
    for (const path of all) {
      const html = page(path);
      expect(html, path).toContain(`<link rel="canonical" href="${LIVE}${path}">`);
      expect(sitemap).toContain(`<loc>${LIVE}${path}</loc>`);
      expect(html.match(/<h1[\s>]/g), path).toHaveLength(1);
      expect(html, path).not.toMatch(/name="robots"/);
      expect(html, path).toContain('href="/privacy-policy/"');
      const refs = [...html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)].map((m) => m[1]);
      const sets = [...html.matchAll(/srcset="([^"]*)"/g)].flatMap((m) => m[1].split(",").map((s) => s.trim().split(" ")[0]));
      for (const ref of [...refs, ...sets]) {
        expect(existsSync(`public${ref}${ref.endsWith("/") ? "index.html" : ""}`), `${path} -> ${ref}`).toBe(true);
      }
    }
  });
});

describe("contact form", () => {
  const good = { project: "Kitchen remodel", zip: "76092", timing: "3 to 6 months", first_name: "Test", phone: "(817) 555-0100" };
  const parse = (over: Record<string, string> = {}) => parseInquiry(new URLSearchParams({ ...good, ...over }));
  it("accepts a complete request", () => {
    const r = parse({ email: "a@example.com", notes: "Line one\nLine two" });
    expect(r).toMatchObject({ kind: "ok", subject: "New website request: Kitchen remodel, 76092", replyTo: "a@example.com" });
    expect(r.kind === "ok" && r.text).toContain("Line one\nLine two");
  });
  it("rejects missing or bad answers and drops bots", () => {
    expect(parse({ first_name: " " }).kind).toBe("invalid");
    expect(parse({ phone: "123" }).kind).toBe("invalid");
    expect(parse({ zip: "7609" }).kind).toBe("invalid");
    expect(parse({ project: "Buy my SEO" }).kind).toBe("invalid");
    expect(parse({ email: "a@b" }).kind).toBe("invalid");
    expect(parse({ company_site: "x" }).kind).toBe("spam");
  });
  it("cannot be used to add email headers or fake lines", () => {
    const r = parse({ first_name: "Eve\r\nBcc: x@example.com" });
    expect(r.kind === "ok" && r.text).toContain("Name: Eve Bcc: x@example.com");
  });
  it("offers the same choices the server accepts", () => {
    const html = page("/contact/");
    for (const m of html.matchAll(/name="project" value="([^"]*)"/g)) expect(parse({ project: m[1] }).kind).toBe("ok");
    const timing = html.match(/<select[^>]*id="timing".*?<\/select>/s)![0];
    const options = [...timing.matchAll(/<option>([^<]*)/g)].map((m) => m[1]);
    expect(options).toHaveLength(4);
    for (const t of options) expect(parse({ timing: t }).kind).toBe("ok");
  });
});
