import { ImageResponse } from "next/og";

// The browser-tab and search-result icon: a "K" on near-black. Swap this file for an icon.png in app/ to use your own.
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#08090A",
          color: "#FFFFFF",
          fontSize: 42,
          fontWeight: 600,
          borderRadius: 14,
        }}
      >
        K
      </div>
    ),
    size
  );
}
