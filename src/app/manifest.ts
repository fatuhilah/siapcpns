import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Siap CPNS",
    short_name: "Siap CPNS",
    description: "Dashboard Persiapan & Alarm Belajar SKD/SKB CPNS",
    start_url: "/",
    display: "standalone",
    background_color: "#F4F5FC",
    theme_color: "#6C5DD3",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
