export const APEX = "cjbuildersoftexas.com";
export const WWW = `www.${APEX}`;

export const PAGES = ["about", "bath-remodeling", "contact", "custom-homes", "custom-storage", "home-additions", "kitchen-remodeling", "our-process", "our-work", "outdoor-living", "privacy-policy", "remodeling", "service-area"];

/** Every page of the old Wix site, sent to its closest new page. */
export const REDIRECTS: Record<string, string> = {
  "/home": "/",
  "/about-us": "/about/",
  "/process": "/our-process/",
  "/contact-us": "/contact/",
  "/book-online": "/contact/",
  "/inquiry-services-page": "/contact/",
  "/kitchen-remodel": "/kitchen-remodeling/",
  "/kitchen-remodels": "/kitchen-remodeling/",
  "/storage-solutions": "/custom-storage/",
  "/custom-closets": "/custom-storage/",
  "/custom-pantry-gallery": "/custom-storage/",
  "/custom-built-in-gallery": "/custom-storage/",
  "/custom-garage-gallery": "/custom-storage/",
  "/custom-closet-gallery": "/custom-storage/",
  "/custom-improvements": "/remodeling/",
  "/portfolio": "/our-work/",
  "/ken-and-cindys-home": "/our-work/",
  "/eric-and-marisas-home": "/our-work/",
  "/copy-of-eric-and-marisa-s-custom-home": "/our-work/",
  "/joe-and-lauras-home": "/our-work/",
  "/john-and-laurens-lake-house": "/our-work/",
  "/josh-and-beths-home": "/our-work/",
  "/privacy": "/privacy-policy/",
};

/** Bare domain, old addresses, /index.html and missing trailing slashes, combined into a single 301. */
export function canonicalRedirect(input: string): string | null {
  const url = new URL(input);
  const before = url.toString();
  if (url.hostname === APEX || url.hostname === WWW) {
    url.hostname = WWW;
    url.protocol = "https:";
  }
  const key = url.pathname.replace(/\/{2,}/g, "/").replace(/\/index\.html$/i, "/").replace(/(.)\/+$/, "$1").toLowerCase();
  if (key === "/") url.pathname = "/";
  else if (Object.hasOwn(REDIRECTS, key)) url.pathname = REDIRECTS[key];
  else if (PAGES.includes(key.slice(1))) url.pathname = `${key}/`;
  return url.toString() === before ? null : url.toString();
}
