import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "هولا — تعلّم الإسباني",
    short_name: "هولا",
    description:
      "تطبيق تفاعلي لتعلّم اللغة الإسبانية: دروس، قواعد، نطق، تصريف أفعال، قصص، محادثات، وكتابة.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fff9ef",
    theme_color: "#7a5cfa",
    dir: "rtl",
    lang: "ar",
    categories: ["education"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
