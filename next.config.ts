import type { NextConfig } from "next";

// Publieke afbeeldingen (bv. de hero-foto op de landingspagina) staan in Supabase Storage —
// de hostnaam volgt uit de eigen project-URL, zodat dit blijft werken als die ooit verandert.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseHost = supabaseUrl ? new URL(supabaseUrl).hostname : undefined;
const supabaseOrigin = supabaseUrl ? new URL(supabaseUrl).origin : "";

// Beperkt waar de pagina naartoe mag praten: ook als er ooit ongewenste code in de pagina terechtkomt,
// kan die gegevens niet naar een andere website sturen. Alleen in productie: de ontwikkelserver heeft
// eval en andere uitzonderingen nodig.
const contentSecurityPolicy = [
  "default-src 'self'",
  // 'wasm-unsafe-eval': nodig voor de bonnetjes-lezer (tekstherkenning in de browser, WebAssembly).
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseOrigin}`.trim(),
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseOrigin}`.trim(),
  "worker-src 'self'",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy }]
    : []),
];

const nextConfig: NextConfig = {
  // De versie waarmee deze pagina is gebouwd; UpdateNotice vergelijkt die met de versie die nu draait.
  env: { NEXT_PUBLIC_DEPLOYMENT_ID: process.env.VERCEL_DEPLOYMENT_ID ?? "dev" },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // De app zelf is privé: nooit in zoekresultaten, ook niet als iemand een link plaatst.
      {
        source: "/(dashboard|kind|noodmap|afdrukken|login|api|auth|reset-wachtwoord|forgot-wachtwoord)/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  images: {
    remotePatterns: supabaseHost
      ? [
          {
            protocol: "https",
            hostname: supabaseHost,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
};

export default nextConfig;
