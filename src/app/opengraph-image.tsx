import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/data";

// The picture shown when a link to the site is shared (LinkedIn, Slack, iMessage). Every page uses it.
export const alt = `${siteConfig.name}, ${siteConfig.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = (file: string) => readFile(join(process.cwd(), "node_modules/geist/dist/fonts/geist-sans", file));

export default async function OpengraphImage() {
  const [regular, medium] = await Promise.all([font("Geist-Regular.ttf"), font("Geist-Medium.ttf")]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          fontFamily: "Geist",
          color: "#08090A",
          // The Carousel's card colours: IBM blue, Clubly peach, Laminar green and Benevolent Bandwidth mint.
          background:
            "radial-gradient(60% 80% at 0% 0%, #DCE6FF, #DCE6FF00), radial-gradient(55% 75% at 100% 0%, #FCEBD3, #FCEBD300), radial-gradient(60% 80% at 0% 100%, #DDF4E5, #DDF4E500), radial-gradient(60% 80% at 100% 100%, #D5F2E8, #D5F2E800)",
          backgroundColor: "#FFFFFF",
        }}
      >
        <div style={{ display: "flex", fontSize: 32, fontWeight: 500 }}>{siteConfig.name}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", fontSize: 64, lineHeight: 1.1, letterSpacing: -1.5, maxWidth: 980 }}>
            Product designer with B2B experience and technical knowledge
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#4B5057" }}>
            Prev. product design intern @ IBM · Cognitive Science @ UC Davis
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "#4B5057" }}>katliu.design</div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist", data: regular, weight: 400 },
        { name: "Geist", data: medium, weight: 500 },
      ],
    }
  );
}
