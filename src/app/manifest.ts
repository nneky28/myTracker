import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MyFit Companion — Personal Wellness & Nutrition",
    short_name: "MyFit",
    description:
      "A calm, locally relevant wellness companion for Nigerian & international nutrition, hydration, weight, movement, and sustainable progress.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F7F1",
    theme_color: "#234C3B",
    orientation: "portrait",
    categories: ["health", "fitness", "lifestyle"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
