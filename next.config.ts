import type { NextConfig } from "next";

// Publieke afbeeldingen (bv. de hero-foto op de landingspagina) staan in Supabase Storage —
// de hostnaam volgt uit de eigen project-URL, zodat dit blijft werken als die ooit verandert.
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const nextConfig: NextConfig = {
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
