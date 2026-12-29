# C & J Custom Builders of Texas

Website for www.cjbuildersoftexas.com. Plain HTML, CSS and JavaScript in `public/`, served by a small Cloudflare Worker in `worker/`.

- `worker/routing.ts`: page list and redirects from the old site
- `worker/inquiry.ts`: contact form checks and email text
- `worker/index.ts`: form delivery, security headers, robots.txt (previews are hidden from search engines)

```
npm install
npm run build     # type check and tests
npm run preview   # run locally
```

To change who receives form requests, verify the address in Cloudflare Email Routing, then update both `allowed_destination_addresses` and `INQUIRY_TO` in `wrangler.jsonc`.
