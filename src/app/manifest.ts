import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jai Unisex Salon",
    short_name: "Jai Salon",
    description:
      "Complete Hair, Skin & Beauty Care for Men & Women. Book services, check live crowd wait times, and shop salon essentials.",
    start_url: "/welcome",
    display: "standalone",
    background_color: "#F6F6F6",
    theme_color: "#141414",
    orientation: "portrait",
    icons: [
      {
        src: "/images/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/images/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
