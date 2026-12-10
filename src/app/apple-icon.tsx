import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #7459D9 0%, #503EC2 100%)",
        color: "white",
        fontWeight: 800,
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ fontSize: 50, lineHeight: 1 }}>CPNS</div>
      <div style={{ fontSize: 22, marginTop: 6, color: "#FBBF24" }}>2026</div>
    </div>,
    { ...size },
  );
}
