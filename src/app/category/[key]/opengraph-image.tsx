import { CATEGORY_METADATA } from "@/lib/caffeine/verified-findings";
import type { CaffeineCategoryKey } from "@/lib/genrank/types";
import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderOgCard,
} from "@/lib/og/renderOgCard";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "카테고리별 카페인 마감표";

export default async function Image({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  const meta = CATEGORY_METADATA[key as CaffeineCategoryKey];

  return renderOgCard({
    title: meta ? `${meta.nameKo} 카페인 마감표` : `카테고리: ${key}`,
    subtitle:
      meta?.descriptionKo ??
      "AI가 추천한 음료 브랜드의 공식 카페인 함량과 밤 11시 취침 마감 시각",
    metricValue: meta ? `${meta.verifiedBrandsCount}` : "40종",
    metricCaption: meta
      ? `GenRank 집계 브랜드 · 질문 ${meta.verifiedQuestionsCount}개`
      : "공식 영양표 검증 음료",
    tone: "midnight",
  });
}
