import {SEO_BRAND} from "../../studio/lib/seo-copy.js";

export const site = {
  name: SEO_BRAND,
  // No recipient has been supplied. Never manufacture a working enquiry URL.
  whatsappUrl: null as string | null
} as const;
