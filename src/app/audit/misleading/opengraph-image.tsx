import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderOgCard,
} from "@/lib/og/renderOgCard";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "AI 오안내 4대 사례 원문 검증";

export default async function Image() {
  return renderOgCard({
    title: "저카페인·휴식 질문에서 발견된 AI 오안내 4건",
    subtitle:
      "당류 제로 100mg 저카페인 혼동 · 오설록 달빛걷기 루이보스 오안내 · 박카스 무카페인 오안내 · 미국·한국 1.6배 규격 충돌",
    metricValue: "4건",
    metricCaption: "공식 영양표와 정면 충돌한 실측 원문 증거",
    tone: "danger",
  });
}
