import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DrinkCutoffMiniClient } from "@/components/DrinkCutoffMiniClient";
import { GenRankAttribution } from "@/components/GenRankAttribution";
import { ExternalArrowIcon } from "@/components/Icons";
import {
  DRINK_CATALOG,
  findSafeAlternatives,
  getDrinkById,
} from "@/lib/caffeine/catalog";
import {
  computeCutoffTime,
  evaluateDailyLimit,
  parseTimeToMinutes,
} from "@/lib/caffeine/pharmacokinetics";
import {
  CATEGORY_METADATA,
  GATE0_WEEK_START,
  SITE_URL,
} from "@/lib/caffeine/verified-findings";
import { genrankCategoryUrl, genrankEntityUrl } from "@/lib/genrank/links";

export function generateStaticParams() {
  return DRINK_CATALOG.map((drink) => ({ id: drink.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const drink = getDrinkById(id);
  if (!drink) {
    return { title: "음료를 찾을 수 없습니다" };
  }

  const cutoff23 = computeCutoffTime({
    drinkMg: drink.caffeineMg,
    existingIntakes: [],
    bedtimeMinutes: 23 * 60,
    referenceMinutes: 16 * 60,
    halfLifeHours: 5,
  });

  const cutoffText =
    cutoff23.status === "always_safe"
      ? "카페인 0mg으로 시각 제한 없음"
      : `밤 11시 취침 기준 마감 시각 ${cutoff23.cutoffTimeLabel}`;

  return {
    title: `${drink.nameKo} 카페인 ${drink.caffeineMg}mg · 마감 시각 계산`,
    description: `${drink.nameKo}(${drink.servingLabelKo}) 공식 카페인 ${drink.caffeineMg}mg. ${cutoffText}. 약동학 반감기 공식과 안전한 AI 추천 대체 음료를 확인하세요.`,
    alternates: { canonical: `/drink/${drink.id}` },
    openGraph: {
      title: `${drink.nameKo} (${drink.caffeineMg}mg) — 몇 시에 잠들까?`,
      description: `${drink.servingLabelKo}, ${cutoffText}. 출처: GenRank.com (${GATE0_WEEK_START} 주).`,
      url: `${SITE_URL}/drink/${drink.id}`,
      images: [
        {
          url: `${SITE_URL}/drink/${drink.id}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: `${drink.nameKo} 카페인 ${drink.caffeineMg}mg 마감 시각`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${drink.nameKo} (${drink.caffeineMg}mg) — 몇 시에 잠들까?`,
      description: `${drink.servingLabelKo}, ${cutoffText}. 출처: GenRank.com`,
      images: [`${SITE_URL}/drink/${drink.id}/opengraph-image`],
    },
  };
}

const BEDTIMES = ["22:00", "23:00", "00:00", "01:00"] as const;

export default async function DrinkDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const drink = getDrinkById(id);
  if (!drink) {
    notFound();
  }

  const categoryMeta = CATEGORY_METADATA[drink.categoryKey];
  const dailyAdult = evaluateDailyLimit({
    totalIntakeMg: drink.caffeineMg,
    profile: "adult",
  });
  const dailyPregnant = evaluateDailyLimit({
    totalIntakeMg: drink.caffeineMg,
    profile: "pregnant",
  });

  const bedtimeRows = BEDTIMES.map((bedStr) => {
    const bedMin = parseTimeToMinutes(bedStr);
    const fast = computeCutoffTime({
      drinkMg: drink.caffeineMg,
      existingIntakes: [],
      bedtimeMinutes: bedMin,
      referenceMinutes: 16 * 60,
      halfLifeHours: 4,
    });
    const standard = computeCutoffTime({
      drinkMg: drink.caffeineMg,
      existingIntakes: [],
      bedtimeMinutes: bedMin,
      referenceMinutes: 16 * 60,
      halfLifeHours: 5,
    });
    const sensitive = computeCutoffTime({
      drinkMg: drink.caffeineMg,
      existingIntakes: [],
      bedtimeMinutes: bedMin,
      referenceMinutes: 16 * 60,
      halfLifeHours: 7,
    });
    return { bedStr, fast, standard, sensitive };
  });

  const safeSwaps = findSafeAlternatives({
    currentTimeMinutes: 16 * 60,
    bedtimeMinutes: 23 * 60,
    existingIntakes: [],
    halfLifeHours: 5,
    excludeDrinkId: drink.id,
    preferredCategoryKey: drink.categoryKey,
    limit: 4,
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <nav aria-label="경로" className="mb-4 flex flex-wrap items-center gap-2 text-xs text-[#57534e]">
        <Link href="/" className="underline hover:text-[#1c1917]">
          마감 시계
        </Link>
        <span>/</span>
        <Link
          href={`/category/${drink.categoryKey}`}
          prefetch={false}
          className="underline hover:text-[#1c1917]"
        >
          {categoryMeta.nameKo}
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#1c1917]">{drink.brandKo}</span>
      </nav>

      <header className="max-w-3xl">
        <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.03em] text-[#1c1917] sm:text-3xl">
          {drink.nameKo}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#57534e] sm:text-base">
          {drink.servingLabelKo} · 공식 1회 카페인{" "}
          <strong className="text-[#1c1917] tabular-nums">{drink.caffeineMg}mg</strong>
          {drink.caffeineRangeMg[0] !== drink.caffeineRangeMg[1] && (
            <span className="tabular-nums">
              {" "}
              (범위 {drink.caffeineRangeMg[0]}~{drink.caffeineRangeMg[1]}mg)
            </span>
          )}{" "}
          · 성인 1일 권고량(400mg)의{" "}
          <strong className="tabular-nums">{dailyAdult.percent}%</strong> · 임산부(300mg)의{" "}
          <strong className="tabular-nums">{dailyPregnant.percent}%</strong>
        </p>
        <p className="mt-2 text-sm text-[#1c1917]">{drink.notesKo}</p>
      </header>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
        <a
          href={drink.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#e4ddd3] bg-white px-3 font-medium text-[#1c1917] hover:bg-[#f3eee6]"
        >
          영양 출처: {drink.sourceLabel}
          <ExternalArrowIcon className="h-3.5 w-3.5" />
        </a>
        <a
          href={genrankEntityUrl(drink.genrankEntitySlug)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#c7d2fe] bg-[#eef2ff] px-3 font-semibold text-[#312e81] hover:bg-[#e0e7ff]"
        >
          GenRank {drink.brandKo} 브랜드 원문
          <ExternalArrowIcon className="h-3.5 w-3.5" />
        </a>
        <a
          href={genrankCategoryUrl(drink.categoryKey)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#e4ddd3] bg-white px-3 font-medium text-[#57534e] hover:text-[#1c1917]"
        >
          GenRank {categoryMeta.nameKo}
          <ExternalArrowIcon className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Interactive Calculator for this Drink */}
      <section className="mt-7" aria-label="이 음료 마감 계산기">
        <DrinkCutoffMiniClient drink={drink} />
      </section>

      {/* Bedtime x Sensitivity Cutoff Table */}
      <section className="mt-10" aria-labelledby="cutoff-table-heading">
        <h2
          id="cutoff-table-heading"
          className="text-lg font-bold tracking-[-0.02em] text-[#1c1917] sm:text-xl"
        >
          취침 시각별 마지막 마감 시각표 (단독 1잔 · 50mg 기준)
        </h2>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-[#e4ddd3] bg-white">
          <table className="w-full min-w-[440px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#e4ddd3] bg-[#faf8f5] text-xs font-semibold text-[#57534e]">
                <th className="px-4 py-3">목표 취침 시각</th>
                <th className="px-4 py-3">빠른 대사 (4h)</th>
                <th className="px-4 py-3">표준 (5h)</th>
                <th className="px-4 py-3">민감 체질 (7h)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece6dc] tabular-nums">
              {bedtimeRows.map((row) => (
                <tr key={row.bedStr}>
                  <td className="px-4 py-3 font-bold text-[#1c1917]">
                    {row.bedStr}
                  </td>
                  <td className="px-4 py-3 text-[#1c1917]">
                    {row.fast.status === "always_safe"
                      ? "제한 없음"
                      : row.fast.cutoffTimeLabel}
                  </td>
                  <td className="px-4 py-3 font-bold text-[#5c331c]">
                    {row.standard.status === "always_safe"
                      ? "제한 없음"
                      : row.standard.cutoffTimeLabel}
                  </td>
                  <td className="px-4 py-3 text-[#b9382c]">
                    {row.sensitive.status === "always_safe"
                      ? "제한 없음"
                      : row.sensitive.cutoffTimeLabel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Safe Alternatives */}
      <section className="mt-10" aria-labelledby="alt-heading">
        <h2
          id="alt-heading"
          className="text-lg font-bold tracking-[-0.02em] text-[#1c1917] sm:text-xl"
        >
          오후 4시 이후 밤 11시 취침을 지키는 대체 음료
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {safeSwaps.map((alt) => (
            <Link
              key={alt.drink.id}
              href={`/drink/${alt.drink.id}`}
              className="flex min-h-16 items-center justify-between gap-3 rounded-xl border border-[#e4ddd3] bg-white px-4 py-3 transition-colors hover:bg-[#f3eee6]"
            >
              <div>
                <p className="text-sm font-bold text-[#1c1917]">
                  {alt.drink.nameKo}
                </p>
                <p className="mt-0.5 text-xs text-[#57534e] tabular-nums">
                  {alt.drink.servingLabelKo} · {alt.drink.caffeineMg}mg
                </p>
              </div>
              <span className="shrink-0 rounded-lg bg-[#ecfdf5] px-2.5 py-1 text-xs font-bold text-[#0f766e] tabular-nums">
                23시 {alt.projectedResidualAtBedtimeMg.toFixed(1)}mg
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-8">
        <GenRankAttribution
          weekStart={GATE0_WEEK_START}
          categoryKey={drink.categoryKey}
          entitySlug={drink.genrankEntitySlug}
          entityName={drink.brandKo}
        />
      </div>
    </main>
  );
}
