import type { MetadataRoute } from "next";
import { APP } from "@/config/app";

export default function robots(): MetadataRoute.Robots {
  if (!APP.indexable) {
    return {
      rules: { userAgent: "*", disallow: "/" },
    };
  }
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${APP.url}/sitemap.xml`,
  };
}
