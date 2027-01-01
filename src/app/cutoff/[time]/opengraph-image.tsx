import { DRINK_CATALOG } from "@/lib/caffeine/catalog";
import { caffeineRemainingAt, SLEEP_THRESHOLD_MG } from "@/lib/caffeine/pharmacokinetics";
import { findCutoffSlot } from "@/lib/caffeine/verified-findings";
import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderOgCard,
} from "@/lib/og/renderOgCard";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "시각별 밤 11시 취침 통과 음료표";

export default async function Image({
  params,
}: {
  params: Promise<{ time: string }>;
}) {
  const { time } = await params;
  const slot = findCutoffSlot(time);
  const mins = slot?.minutes ?? 16 * 60;
  const safeCount = DRINK_CATALOG.filter(
    (d) =>
      caffeineRemainingAt([{ timeMinutes: mins, caffeineMg: d.caffeineMg }], 23 * 60, 5) <=
      SLEEP_THRESHOLD_MG,
  ).length;

  return renderOgCard({
    title: `${slot?.koreanLabel ?? time}에 마셔도 밤 11시에 잠드는 음료`,
    subtitle: `공식 영양표 40종 중 표준 반감기(5시간) 기준 밤 11시 체내 잔류 50mg 이하 통과 음료`,
    metricValue: `${safeCount}/${DRINK_CATALOG.length}`,
    metricCaption: `${slot?.timeLabel ?? time} 기준 수면 경계선 통과 음료 수`,
    tone: safeCount < 20 ? "danger" : "safe",
  });
}
