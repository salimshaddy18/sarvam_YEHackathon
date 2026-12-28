import type { MetadataRoute } from "next";
import { en } from "@/lib/i18n/messages/en";
import { papers } from "@/lib/theme";

/** Lets people put the app on their phone or computer, with its own icon and
 * window. Browsers read this once, without knowing the reader's language. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/library",
    name: "BookedIn",
    short_name: "BookedIn",
    description: en.landing.intro,
    lang: "en",
    start_url: "/library",
    display: "standalone",
    background_color: papers.banyan.light,
    theme_color: papers.banyan.light,
    categories: ["books", "education", "social"],
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
