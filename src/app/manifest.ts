import type { MetadataRoute } from "next";
import { APP_BRAND, APP_LOGO } from "@/lib/constants/branding";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_BRAND.name,
    short_name: APP_BRAND.name,
    description: APP_BRAND.description,
    start_url: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone"],
    background_color: APP_LOGO.backgroundColor,
    theme_color: APP_LOGO.backgroundColor,
    icons: [
      { src: APP_LOGO.svg, sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: APP_LOGO.icon192, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: APP_LOGO.icon512, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: APP_LOGO.iconMaskable, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    screenshots: [
      {
        src: APP_LOGO.icon512,
        sizes: "512x512",
        type: "image/png",
        form_factor: "wide",
      },
    ],
    categories: ["productivity", "utilities"],
    lang: "en",
    dir: "ltr",
    orientation: "any",
    prefer_related_applications: false,
  };
}
