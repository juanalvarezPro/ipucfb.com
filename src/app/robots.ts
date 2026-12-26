import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/church";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/design-system", "/jovenes/equipo", "/jovenes/cuenta", "/jovenes/entrar", "/jovenes/qr"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
