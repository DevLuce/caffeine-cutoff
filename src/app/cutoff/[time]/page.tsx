import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GenRankAttribution } from "@/components/GenRankAttribution";
import { ExternalArrowIcon } from "@/components/Icons";
import { DRINK_CATALOG } from "@/lib/caffeine/catalog";
import {
  caffeineRemainingAt,
  SLEEP_THRESHOLD_MG,
} from "@/lib/caffeine/pharmacokinetics";
import {
  CUTOFF_TIME_SLOTS,
  findCutoffSlot,
  GATE0_WEEK_START,
  SITE_URL,
} from "@/lib/caffeine/verified-findings";
import { genrankEntityUrl } from "@/lib/genrank/links";

export function generateStaticParams() {
  return CUTOFF_TIME_SLOTS.map((slot) => ({ time: slot.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ time: string }>;
}): Promise<Metadata> {
  const { time } = await params;
  const slot = findCutoffSlot(time);
  if (!slot) {
    return { title: "시각 페이지를 찾을 수 없습니다" };
  }

  const titleText = `${slot.koreanLabel}(${slot.timeLabel})에 마셔도 밤 11시에 잠드는 음료`;
  const descText = `${slot.timeLabel}에 섭취했을 때 밤 11시 체내 잔류 카페인이 수면 경계선(50mg) 이하로 내려가는 음료와 초과하는 음료를 반감기 공식(5시간)으로 분류했습니다.`;
  const ogImg = `${SITE_URL}/cutoff/${slot.slug}/opengraph-image`;

  return {
    title: titleText,
    description: descText,
    alternates: { canonical: `/cutoff/${slot.slug}` },
    openGraph: {
      title: `${titleText} | 몇 시에 잠들까?`,
      description: descText,
      url: `${SITE_URL}/cutoff/${slot.slug}`,
      images: [{ url: ogImg, width: 1200, height: 630, alt: titleText }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${titleText} | 몇 시에 잠들까?`,
      description: descText,
      images: [ogImg],
    },
  };
}

export default async function CutoffTimePage({
  params,
}: {
  params: Promise<{ time: string }>;
}) {
  const { time } = await params;
  const slot = findCutoffSlot(time);
  if (!slot) {
    notFound();
  }

  const bedtimeMin = 23 * 60;
  const hoursToBed = (bedtimeMin - slot.minutes) / 60;
  const maxSafeMgStandard = Math.floor(
    SLEEP_THRESHOLD_MG / Math.pow(0.5, hoursToBed / 5),
  );
  const maxSafeMgWithMorning = Math.max(
    0,
    Math.floor(
      (SLEEP_THRESHOLD_MG -
        caffeineRemainingAt([{ timeMinutes: 9 * 60, caffeineMg: 150 }], bedtimeMin, 5)) /
        Math.pow(0.5, hoursToBed / 5),
    ),
  );

  const evaluated = DRINK_CATALOG.map((drink) => {
    const residualStandard =
      Math.round(
        caffeineRemainingAt(
          [{ timeMinutes: slot.minutes, caffeineMg: drink.caffeineMg }],
          bedtimeMin,
          5,
        ) * 10,
      ) / 10;
    const residualWithMorning =
      Math.round(
        caffeineRemainingAt(
          [
            { timeMinutes: 9 * 60, caffeineMg: 150 },
            { timeMinutes: slot.minutes, caffeineMg: drink.caffeineMg },
          ],
          bedtimeMin,
          5,
        ) * 10,
      ) / 10;
    return { drink, residualStandard, residualWithMorning };
  });

  const safeDrinks = evaluated
    .filter((item) => item.residualStandard <= SLEEP_THRESHOLD_MG)
    .sort((a, b) => a.residualStandard - b.residualStandard);

  const exceedDrinks = evaluated
    .filter((item) => item.residualStandard > SLEEP_THRESHOLD_MG)
    .sort((a, b) => b.residualStandard - a.residualStandard);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-5 flex flex-wrap gap-1.5">
        {CUTOFF_TIME_SLOTS.map((s) => (
          <Link
            key={s.slug}
            href={`/cutoff/${s.slug}`}
            className={`inline-flex min-h-10 items-center rounded-lg border px-2.5 text-xs font-semibold tabular-nums transition-colors ${
              s.slug === slot.slug
                ? "border-[#1c1917] bg-[#1c1917] text-white"
                : "border-[#e4ddd3] bg-white text-[#57534e] hover:bg-[#f3eee6]"
            }`}
          >
            {s.timeLabel}
          </Link>
        ))}
      </div>

      <header className="max-w-3xl">
        <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.03em] text-[#1c1917] sm:text-3xl">
          {slot.koreanLabel}({slot.timeLabel})에 마셔도 밤 11시에 잠드는 음료
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#57534e] sm:text-base">
          취침(23:00)까지 남은 시간은{" "}
          <strong className="text-[#1c1917] tabular-nums">{hoursToBed}시간</strong>
          입니다. 표준 반감기(5시간) 기준 단독 1잔 허용 상한은{" "}
          <strong className="text-[#0f766e] tabular-nums">
            {maxSafeMgStandard}mg
          </strong>
          이며, 오전 9시 아메리카노 1잔(150mg)을 이미 마셨다면 상한이{" "}
          <strong className="text-[#b9382c] tabular-nums">
            {maxSafeMgWithMorning}mg
          </strong>
          까지 낮아집니다.
        </p>
      </header>

      {/* Safe Pass List */}
      <section className="mt-8" aria-labelledby="safe-list-heading">
        <h2
          id="safe-list-heading"
          className="text-lg font-bold tracking-[-0.02em] text-[#0f766e]"
        >
          밤 11시 50mg 이하 통과 음료 ({safeDrinks.length}종)
        </h2>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {safeDrinks.map(({ drink, residualStandard, residualWithMorning }) => (
            <div
              key={drink.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#99f6e4] bg-white px-4 py-3"
            >
              <div className="min-w-0">
                <Link
                  href={`/drink/${drink.id}`}
                  className="block truncate text-sm font-bold text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                >
                  {drink.nameKo}
                </Link>
                <p className="mt-0.5 text-xs text-[#57534e] tabular-nums">
                  {drink.caffeineMg}mg · 아침 1잔 누적 시 23시{" "}
                  <strong
                    className={
                      residualWithMorning > 50 ? "text-[#b9382c]" : "text-[#0f766e]"
                    }
                  >
                    {residualWithMorning.toFixed(1)}mg
                  </strong>
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="rounded-lg bg-[#ecfdf5] px-2 py-0.5 text-xs font-bold text-[#0f766e] tabular-nums">
                  23시 {residualStandard.toFixed(1)}mg
                </span>
                <a
                  href={genrankEntityUrl(drink.genrankEntitySlug)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-[11px] text-[#312e81] underline"
                >
                  GenRank
                  <ExternalArrowIcon className="h-3 w-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Exceeds 50mg List */}
      <section className="mt-10" aria-labelledby="exceed-list-heading">
        <h2
          id="exceed-list-heading"
          className="text-lg font-bold tracking-[-0.02em] text-[#b9382c]"
        >
          밤 11시 50mg 초과 주의 음료 ({exceedDrinks.length}종)
        </h2>
        {exceedDrinks.length === 0 ? (
          <p className="mt-3 rounded-xl border border-[#e4ddd3] bg-white p-4 text-sm text-[#57534e]">
            이 시각에는 단독 1잔 기준 50mg을 초과하는 음료가 없습니다. 단, 오전
            커피 누적이나 민감 체질(반감기 7시간)에서는 대용량 아메리카노가
            경계선을 넘을 수 있습니다.
          </p>
        ) : (
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {exceedDrinks.map(({ drink, residualStandard }) => (
              <div
                key={drink.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#fecaca] bg-[#fef2f2]/60 px-4 py-3"
              >
                <div className="min-w-0">
                  <Link
                    href={`/drink/${drink.id}`}
                    className="block truncate text-sm font-bold text-[#1c1917] underline decoration-[#f5b7b1] hover:decoration-[#991b1b]"
                  >
                    {drink.nameKo}
                  </Link>
                  <p className="mt-0.5 text-xs text-[#7f1d1d] tabular-nums">
                    공식 {drink.caffeineMg}mg ({drink.servingLabelKo})
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-[#fef2f2] px-2.5 py-1 text-xs font-bold text-[#b9382c] tabular-nums">
                  23시 {residualStandard.toFixed(1)}mg
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="mt-8">
        <GenRankAttribution
          weekStart={GATE0_WEEK_START}
          categoryKey="products-food-coffee"
        />
      </div>
    </main>
  );
}
