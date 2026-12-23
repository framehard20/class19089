import { ImageResponse } from "next/og";
import { PRICE_LABEL, site } from "@/content/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = site.title;

export default function Image() {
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
          background: "#d9300f",
          color: "#fff",
        }}
      >
        <div style={{ fontSize: 40 }}>{site.name}</div>
        <div style={{ fontSize: 84, lineHeight: 1.05, letterSpacing: -3 }}>{site.title}</div>
        <div style={{ fontSize: 40 }}>{`${PRICE_LABEL} · un solo pago, para siempre`}</div>
      </div>
    ),
    size,
  );
}
