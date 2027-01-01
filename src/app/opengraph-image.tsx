import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderOgCard,
} from "@/lib/og/renderOgCard";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "몇 시에 잠들까? — AI 추천 커피·차 카페인 마감 시계";

export default async function Image() {
  return renderOgCard({
    title: "지금 이 커피를 마시면, 오늘 밤 몇 시에 잠들까?",
    titleLines: ["지금 이 커피를 마시면,", "오늘 밤 몇 시에 잠들까?"],
    subtitle:
      "커피·차 AI 답변 60편 중 58편이 빠뜨린 카페인 mg과 밤 11시 수면 경계선(50mg)을 반감기 공식으로 계산합니다.",
    metricValue: "96.7%",
    metricCaption: "커피·차 AI 답변 카페인 mg 누락률",
    metricCaptionLines: ["커피·차 AI 답변", "카페인 mg 누락률"],
    tone: "danger",
  });
}
