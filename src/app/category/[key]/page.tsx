import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GenRankAttribution } from "@/components/GenRankAttribution";
import { ExternalArrowIcon } from "@/components/Icons";
import { getDrinksByCategory } from "@/lib/caffeine/catalog";
import { computeCutoffTime } from "@/lib/caffeine/pharmacokinetics";
import {
  CATEGORY_METADATA,
  GATE0_WEEK_START,
  getQuestionsByCategory,
  SITE_URL,
} from "@/lib/caffeine/verified-findings";
import {
  genrankCategoryUrl,
  genrankEntityUrl,
  genrankQuestionUrl,
  genrankWeekCategoryUrl,
} from "@/lib/genrank/links";
import { getCategoryRankingsCached } from "@/lib/genrank/service";
import {
  CAFFEINE_CATEGORY_KEYS,
  type CaffeineCategoryKey,
  type GenRankRankingItemRaw,
} from "@/lib/genrank/types";

export const revalidate = 86400;

function isCaffeineCategoryKey(value: string): value is CaffeineCategoryKey {
  return (CAFFEINE_CATEGORY_KEYS as readonly string[]).includes(value);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ key: string }>;
}): Promise<Metadata> {
  const { key } = await params;
  if (!isCaffeineCategoryKey(key)) {
    return { title: "카테고리를 찾을 수 없습니다" };
  }
  const meta = CATEGORY_METADATA[key];
  const titleText = `${meta.nameKo} AI 추천 카페인 마감표`;
  const descText = `${meta.descriptionKo}. GenRank.com ${GATE0_WEEK_START} 주 측정 기준 ${meta.verifiedQuestionsCount}개 질문과 ${meta.verifiedBrandsCount}개 브랜드 연결.`;
  const ogImg = `${SITE_URL}/category/${key}/opengraph-image`;
  return {
    title: titleText,
    description: descText,
    alternates: { canonical: `/category/${key}` },
    openGraph: {
      title: `${titleText} | 몇 시에 잠들까?`,
      description: descText,
      url: `${SITE_URL}/category/${key}`,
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

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  if (!isCaffeineCategoryKey(key)) {
    notFound();
  }

  const meta = CATEGORY_METADATA[key];
  const drinks = getDrinksByCategory(key);
  const questions = getQuestionsByCategory(key);

  let topRankings: GenRankRankingItemRaw[] = [];
  let weekStart = GATE0_WEEK_START;

  try {
    const rankingsRes = await getCategoryRankingsCached(key, GATE0_WEEK_START);
    topRankings = (rankingsRes.data.rankings ?? []).slice(0, 12);
    if (rankingsRes.data.week_start) {
      weekStart = rankingsRes.data.week_start;
    }
  } catch {
    // Graceful fallback: catalog & question list still render cleanly
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-5 flex flex-wrap gap-2">
        {CAFFEINE_CATEGORY_KEYS.map((catKey) => {
          const item = CATEGORY_METADATA[catKey];
          return (
            <Link
              key={catKey}
              href={`/category/${catKey}`}
              prefetch={false}
              className={`inline-flex min-h-11 items-center rounded-xl border px-3.5 text-sm font-semibold transition-colors ${
                catKey === key
                  ? "border-[#1c1917] bg-[#1c1917] text-white"
                  : "border-[#e4ddd3] bg-white text-[#57534e] hover:bg-[#f3eee6] hover:text-[#1c1917]"
              }`}
            >
              {item.nameKo}
            </Link>
          );
        })}
      </div>

      <header className="max-w-3xl">
        <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.03em] text-[#1c1917] sm:text-3xl">
          {meta.nameKo} 카페인 마감 시각표
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#57534e] sm:text-base">
          {meta.descriptionKo}.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5 text-xs">
          <a
            href={genrankWeekCategoryUrl(weekStart, key)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-[#c7d2fe] bg-[#eef2ff] px-3.5 font-semibold text-[#312e81] hover:bg-[#e0e7ff]"
          >
            GenRank {weekStart} 주 원본
            <ExternalArrowIcon className="h-3.5 w-3.5" />
          </a>
          <a
            href={genrankCategoryUrl(key)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-[#e4ddd3] bg-white px-3.5 font-medium text-[#57534e] hover:text-[#1c1917]"
          >
            GenRank 최신 카테고리
            <ExternalArrowIcon className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      {/* Catalog Drinks Cutoff Table */}
      <section className="mt-8" aria-labelledby="cat-drinks-heading">
        <h2
          id="cat-drinks-heading"
          className="text-lg font-bold tracking-[-0.02em] text-[#1c1917]"
        >
          공식 영양표 검증 음료 ({drinks.length}종 · 밤 11시 취침 기준)
        </h2>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-[#e4ddd3] bg-white">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#e4ddd3] bg-[#faf8f5] text-xs font-semibold text-[#57534e]">
                <th className="px-4 py-3">음료명</th>
                <th className="px-4 py-3">1회 카페인</th>
                <th className="px-4 py-3">마감 시각 (표준 5h)</th>
                <th className="px-4 py-3">GenRank 브랜드</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece6dc] tabular-nums">
              {drinks.map((drink) => {
                const cutoff = computeCutoffTime({
                  drinkMg: drink.caffeineMg,
                  existingIntakes: [],
                  bedtimeMinutes: 23 * 60,
                  referenceMinutes: 16 * 60,
                  halfLifeHours: 5,
                });
                return (
                  <tr key={drink.id}>
                    <td className="px-4 py-3">
                      <Link
                        href={`/drink/${drink.id}`}
                        className="font-semibold text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                      >
                        {drink.nameKo}
                      </Link>
                      <span className="block text-xs text-[#57534e]">
                        {drink.servingLabelKo}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-[#1c1917]">
                      {drink.caffeineMg}mg
                    </td>
                    <td
                      className={`px-4 py-3 font-bold ${
                        drink.caffeineMg >= 132
                          ? "text-[#b9382c]"
                          : drink.caffeineMg <= 26
                            ? "text-[#0f766e]"
                            : "text-[#5c331c]"
                      }`}
                    >
                      {cutoff.status === "always_safe"
                        ? "제한 없음"
                        : cutoff.cutoffTimeLabel}
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={genrankEntityUrl(drink.genrankEntitySlug)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center gap-0.5 text-xs font-medium text-[#312e81] underline"
                      >
                        {drink.brandKo}
                        <ExternalArrowIcon className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Live GenRank Top Rankings */}
      {topRankings.length > 0 && (
        <section className="mt-10" aria-labelledby="cat-rankings-heading">
          <h2
            id="cat-rankings-heading"
            className="text-lg font-bold tracking-[-0.02em] text-[#1c1917]"
          >
            GenRank.com {weekStart} 주 AI 추천 상위 브랜드
          </h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {topRankings.map((item) => (
              <a
                key={item.slug}
                href={genrankEntityUrl(item.slug)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-12 items-center justify-between rounded-xl border border-[#e4ddd3] bg-white px-3.5 py-2.5 text-sm hover:bg-[#f3eee6]"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="w-6 shrink-0 text-xs font-bold text-[#57534e] tabular-nums">
                    #{item.rank}
                  </span>
                  <span className="truncate font-semibold text-[#1c1917]">
                    {item.name}
                  </span>
                </span>
                <ExternalArrowIcon className="h-3.5 w-3.5 shrink-0 text-[#57534e]" />
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Real Category Questions (prefetch={false} for quota protection) */}
      <section className="mt-10" aria-labelledby="cat-questions-heading">
        <h2
          id="cat-questions-heading"
          className="text-lg font-bold tracking-[-0.02em] text-[#1c1917]"
        >
          이 카테고리의 실측 질문 원문 감사 ({questions.length}개)
        </h2>
        <ul className="mt-3 divide-y divide-[#e4ddd3] rounded-2xl border border-[#e4ddd3] bg-white">
          {questions.map((q) => (
            <li
              key={q.slug}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
            >
              <Link
                href={`/question/${q.slug}`}
                prefetch={false}
                className="inline-flex min-h-10 items-center text-sm font-semibold text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
              >
                {q.labelKo}
              </Link>
              <a
                href={genrankQuestionUrl(q.slug)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-0.5 text-xs font-medium text-[#312e81] underline"
              >
                GenRank 원문
                <ExternalArrowIcon className="h-3.5 w-3.5" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-8">
        <GenRankAttribution weekStart={weekStart} categoryKey={key} />
      </div>
    </main>
  );
}
