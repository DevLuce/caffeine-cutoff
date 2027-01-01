import type { Metadata, Viewport } from "next";
import { PwaServiceWorkerRegistrar } from "@/components/PwaManager";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SITE_URL } from "@/lib/caffeine/verified-findings";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#1E293B",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "몇시에잠들까",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }],
  },
  title: {
    default: "몇 시에 잠들까? — AI 추천 커피·차 카페인 마감 시계",
    template: "%s | 몇 시에 잠들까?",
  },
  description:
    "오후에 AI가 추천한 커피·차·에너지음료를 지금 마시면 취침 시각에 체내에 남는 카페인 양(mg)과 마지막 마감 시각을 반감기 공식으로 계산합니다.",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "몇 시에 잠들까?",
    title: "몇 시에 잠들까? — AI 추천 커피·차 카페인 마감 시계",
    description:
      "커피·차 AI 추천 답변 96.7%가 빠뜨린 카페인 mg과 밤 11시 수면 경계선(50mg)을 반감기 공식으로 계산합니다.",
  },
  twitter: {
    card: "summary_large_image",
    title: "몇 시에 잠들까? — 카페인 마감 시계",
    description:
      "오후 커피·차 한 잔이 오늘 밤 11시 체내에 얼마나 남는지 반감기 공식으로 확인하세요.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-screen bg-[#faf8f5] text-[#1c1917] antialiased">
        <PwaServiceWorkerRegistrar />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
