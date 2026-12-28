import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ExOwn — Campus marketplace",
    short_name: "ExOwn",
    description: "Buy, sell, rent and exchange on your campus.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#230D14",
    theme_color: "#230D14",
    lang: "en",
    icons: [
      { src: "/app-icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app-icons/512", sizes: "512x512", type: "image/png", purpose: "any" }
    ],
    shortcuts: [
      { name: "Explore listings", url: "/search" },
      { name: "Post a listing", url: "/sell" },
      { name: "Messages", url: "/chat" }
    ]
  };
}
