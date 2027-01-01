import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "몇 시에 잠들까? — 카페인 마감 시계",
  description:
    "오후에 커피나 차를 주문하기 전, AI가 추천한 음료를 지금 마시면 취침 시각에 체내에 남는 카페인을 반감기 공식으로 계산합니다.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
