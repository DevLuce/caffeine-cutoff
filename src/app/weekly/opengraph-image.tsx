import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderOgCard,
} from "@/lib/og/renderOgCard";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "2주간 AI 추천 음료 교체율 타임라인";

export default async function Image() {
  return renderOgCard({
    title: "2주 만에 AI 추천 음료의 절반 이상이 바뀌었습니다",
    subtitle:
      "2026-12-13 주와 2026-12-27 주 비교: 캡슐 커피 73.7% · 밤샘 에너지음료 50.0% · 티 브랜드 39.3% 교체",
    metricValue: "56.5%",
    metricCaption: "3개 핵심 질문 92개 중 52개 2주 교체",
    tone: "midnight",
  });
}
