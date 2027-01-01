import { getDrinkById } from "@/lib/caffeine/catalog";
import { computeCutoffTime } from "@/lib/caffeine/pharmacokinetics";
import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderOgCard,
} from "@/lib/og/renderOgCard";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "음료별 카페인 마감 시각 카드";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const drink = getDrinkById(id);

  if (!drink) {
    return renderOgCard({
      title: "음료별 카페인 마감 시각",
      subtitle: "공식 영양표 기준 1회 카페인(mg)과 밤 11시 수면 경계선 계산",
      metricValue: "50mg",
      metricCaption: "취침 시각 체내 잔류 수면 경계선",
      tone: "midnight",
    });
  }

  const cutoff = computeCutoffTime({
    drinkMg: drink.caffeineMg,
    existingIntakes: [],
    bedtimeMinutes: 23 * 60,
    referenceMinutes: 16 * 60,
    halfLifeHours: 5,
  });

  return renderOgCard({
    title: drink.nameKo,
    subtitle: `${drink.servingLabelKo} · 공식 카페인 ${drink.caffeineMg}mg (${drink.sourceLabel})`,
    metricValue:
      cutoff.status === "always_safe"
        ? "제한 없음"
        : cutoff.cutoffTimeLabel ?? "초과",
    metricCaption:
      cutoff.status === "always_safe"
        ? "카페인 0mg 안전 음료"
        : "밤 11시 취침 기준 마지막 마감 시각 (반감기 5h)",
    tone: drink.caffeineMg >= 132 ? "danger" : drink.caffeineMg <= 26 ? "safe" : "midnight",
  });
}
