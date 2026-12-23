import { ImageResponse } from "next/og";

// The picture shown when a page is shared on X, LinkedIn and the like.
// ImageResponse supports only flexbox and inline styles.

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

type Card = { kicker: string; title: string; accent: string; footer: string };

function titleSize(title: string): number {
  if (title.length <= 40) return 76;
  if (title.length <= 80) return 62;
  return 50;
}

export function socialCard({ kicker, title, accent, footer }: Card): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#fafafa",
          color: "#171717",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ width: 24, height: "100%", background: accent, display: "flex" }} />
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "72px 80px",
          }}
        >
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700, color: accent, letterSpacing: 2, textTransform: "uppercase" }}>
            {kicker}
          </div>
          <div style={{ display: "flex", fontSize: titleSize(title), fontWeight: 700, lineHeight: 1.15, letterSpacing: -1 }}>
            {title.length > 140 ? `${title.slice(0, 137)}…` : title}
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#525252" }}>{footer}</div>
        </div>
      </div>
    ),
    ogSize,
  );
}
