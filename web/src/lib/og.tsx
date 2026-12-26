import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const BRAND = "#0F766E";
const BRAND_DARK = "#115E59";

export const latin = (value: string | undefined | null, max = 120) => {
  const clean = (value ?? "")
    .replace(/[^\u0020-\u007E\u00A0-\u024F\u2013\u2014\u00B7]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

interface OgCardProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  lines?: string[];
}

export const ogCard = ({ eyebrow, title, subtitle, lines = [] }: OgCardProps) =>
  new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: BRAND, color: "white", padding: 64, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: "white", color: BRAND, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, fontWeight: 800 }}>
              D
            </div>
            <div style={{ fontSize: 34, fontWeight: 700 }}>DocTimings</div>
          </div>
          <div style={{ display: "flex", fontSize: 24, padding: "8px 20px", borderRadius: 999, background: BRAND_DARK, color: "#CCFBF1" }}>{latin(eyebrow, 40)}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", gap: 14 }}>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.1 }}>{latin(title, 60) || "Doctor chamber timings"}</div>
          {subtitle && <div style={{ fontSize: 36, color: "#CCFBF1", fontWeight: 600 }}>{latin(subtitle, 70)}</div>}
          {lines.filter(Boolean).map((line, index) => (
            <div key={index} style={{ fontSize: 28, color: "white", opacity: 0.9 }}>
              {latin(line, 90)}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", marginTop: 36, fontSize: 22, color: "#99F6E4" }}>Chamber timings · Call the clinic to confirm before visiting</div>
      </div>
    ),
    OG_SIZE
  );
