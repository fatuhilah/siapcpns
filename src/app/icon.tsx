import { ImageResponse } from "next/og";

export function generateImageMetadata() {
  return [
    { contentType: "image/png", size: { width: 192, height: 192 }, id: "192" },
    { contentType: "image/png", size: { width: 512, height: 512 }, id: "512" },
  ];
}

export default async function Icon({ id }: { id: Promise<string> | string }) {
  const resolvedId = await id;
  const size = resolvedId === "192" ? 192 : 512;
  const fontSize = resolvedId === "192" ? 54 : 144;
  const subSize = resolvedId === "192" ? 24 : 64;
  const radius = resolvedId === "192" ? 42 : 112;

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
        borderRadius: radius,
        color: "white",
        fontWeight: 800,
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ fontSize, lineHeight: 1, letterSpacing: "-0.04em" }}>
        CPNS
      </div>
      <div style={{ fontSize: subSize, marginTop: 8, color: "#FBBF24" }}>
        2026
      </div>
    </div>,
    { width: size, height: size },
  );
}
