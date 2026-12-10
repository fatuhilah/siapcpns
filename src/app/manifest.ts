import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Dashboard Monitoring Belajar SKD & SKB",
    short_name: "Monitoring Belajar CPNS",
    description: "Aplikasi Persiapan & Alarm Belajar SKD/SKB CPNS",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F4F5FC",
    theme_color: "#6C5DD3",
    icons: [
      {
        src: "/icon/192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
