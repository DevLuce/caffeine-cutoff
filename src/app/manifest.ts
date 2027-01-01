import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "몇 시에 잠들까?",
    short_name: "몇시에잠들까",
    description:
      "오후 커피·차 섭취 시 취침 시각 체내 잔류 카페인과 마지막 마감 시각을 반감기 공식으로 계산하는 카페인 마감 시계",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF8F5",
    theme_color: "#1E293B",
    lang: "ko",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
