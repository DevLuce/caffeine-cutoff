import { findVerifiedQuestion } from "@/lib/caffeine/verified-findings";
import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderOgCard,
} from "@/lib/og/renderOgCard";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "AI 질문 답변 카페인 원문 감사";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const known = findVerifiedQuestion(slug);

  return renderOgCard({
    title: known ? known.labelKo : `질문 원문 감사: ${slug}`,
    subtitle:
      "6개 AI 모델 답변 원문에서 카페인 mg 기재 여부, 수면 주의, 오후 4시 섭취 시 밤 11시 50mg 초과 여부를 검산했습니다.",
    metricValue: "6 AI",
    metricCaption: "Claude · Gemini · GPT · Google · Naver 전수 대조",
    tone: "midnight",
  });
}
