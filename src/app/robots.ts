import type { MetadataRoute } from "next";

/** Alleen de landingspagina en de juridische pagina's zijn voor zoekmachines; de app zelf is privé. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/kind", "/noodmap", "/afdrukken", "/api", "/login", "/auth", "/reset-wachtwoord", "/forgot-wachtwoord"],
      },
    ],
  };
}
