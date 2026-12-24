import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stekkie",
    short_name: "Stekkie",
    description: "Grip op je huis en huishouden: budget, kosten, sparen, onderhoud en documenten op één plek.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f4f9f0",
    theme_color: "#f4f9f0",
    // Lang indrukken op het icoon (Android): meteen naar een uitgave of de boodschappenlijst.
    shortcuts: [
      { name: "Uitgave toevoegen", short_name: "Uitgave", url: "/dashboard/huishoudboekje?nieuw=1", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Boodschappenlijst", short_name: "Boodschappen", url: "/dashboard/boodschappenlijst", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Agenda", url: "/dashboard/agenda", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
    // Een foto of pdf van een bonnetje delen naar Stekkie (Android): zie public/sw.js en /delen.
    share_target: {
      action: "/delen",
      method: "POST",
      enctype: "multipart/form-data",
      params: { files: [{ name: "bon", accept: ["image/*", "application/pdf"] }] },
    },
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
