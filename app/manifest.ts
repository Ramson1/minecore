import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MineCore — Power Your Crypto Mining Journey",
    short_name: "MineCore",
    description:
      "MineCore owns and operates professional mining hardware and rents hashrate capacity through fixed-term contracts.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#091B2E",
    theme_color: "#091B2E",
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
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
