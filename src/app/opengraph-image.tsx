import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Stekkie: grip op je huis en huishouden";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** De afbeelding die verschijnt als je een link naar Stekkie deelt (WhatsApp, e-mail, enzovoort). */
export default async function OpengraphImage() {
  const logo = await readFile(path.join(process.cwd(), "public", "logo-light.png"));
  const src = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 96px",
          background: "radial-gradient(900px 520px at 20% 0%, #1f5a3a, #10140d 70%)",
          color: "#f2f5ee",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} width={420} height={135} alt="" />
        <div style={{ marginTop: 56, fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>Grip op je huis en huishouden.</div>
        <div style={{ marginTop: 24, fontSize: 32, color: "#9aa692" }}>Budget, sparen, agenda, onderhoud en documenten op één plek.</div>
      </div>
    ),
    size,
  );
}
