import type { Metadata } from "next";
import Link from "next/link";
import { GenRankAttribution } from "@/components/GenRankAttribution";
import { ExternalArrowIcon } from "@/components/Icons";
import {
  GATE0_COMPARE_WEEK,
  GATE0_WEEK_START,
  SITE_URL,
  VERIFIED_WEEKLY_CHURN,
  type WeeklyChurnSnapshot,
} from "@/lib/caffeine/verified-findings";
import {
  genrankEntityUrl,
  genrankQuestionUrl,
  genrankWeekCategoryUrl,
} from "@/lib/genrank/links";
import { getWeeklyChangesOverview } from "@/lib/genrank/service";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "2주간 AI 추천 음료 교체 타임라인 (56.5% 변동)",
  description:
    "GenRank.com 2026-12-13 주와 2026-12-27 주 비교: 단 2주 만에 AI 추천 음료 92개 중 52개(56.5%)가 목록에서 사라졌습니다.",
  alternates: { canonical: "/weekly" },
  openGraph: {
    title: "2주간 AI 추천 음료 교체 타임라인 (56.5% 변동) | 몇 시에 잠들까?",
    description:
      "단 2주 만에 AI 추천 음료 56.5%가 교체된 실측 기록. 출처: GenRank.com",
    url: `${SITE_URL}/weekly`,
    images: [
      {
        url: `${SITE_URL}/weekly/opengraph-image`,
        width: 1200,
        height: 630,
        alt: "2주간 AI 추천 음료 56.5% 교체 타임라인",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "2주간 AI 추천 음료 교체 타임라인 (56.5% 변동) | 몇 시에 잠들까?",
    description:
      "캡슐 73.7% · 에너지음료 50.0% · 티 39.3% 교체 실측. 출처: GenRank.com",
    images: [`${SITE_URL}/weekly/opengraph-image`],
  },
};

export default async function WeeklyChurnPage() {
  let snapshots: WeeklyChurnSnapshot[] = [...VERIFIED_WEEKLY_CHURN];
  let latestWeek = GATE0_WEEK_START;
  let compareWeek = GATE0_COMPARE_WEEK;
  let dataOrigin: "live" | "snapshot" = "snapshot";

  try {
    const live = await getWeeklyChangesOverview();
    if (live.highlights.length > 0 && live.compareWeek) {
      latestWeek = live.latestWeek;
      compareWeek = live.compareWeek;
      dataOrigin = "live";
      snapshots = live.highlights.map((h) => ({
        categoryKey: h.categoryKey,
        questionSlug: h.questionSlug,
        questionTextKo: h.questionText,
        previousWeek: h.compareWeek,
        currentWeek: h.latestWeek,
        previousCount: h.comparison.previousEntityCount,
        currentCount: h.comparison.currentEntityCount,
        stayedCount: h.comparison.stayedSlugs.length,
        droppedCount: h.comparison.droppedSlugs.length,
        addedCount: h.comparison.addedSlugs.length,
        churnRate: h.comparison.churnRate,
        sampleDropped: h.comparison.droppedSlugs.slice(0, 6),
        sampleAdded: h.comparison.addedSlugs.slice(0, 6),
      }));
    }
  } catch {
    // Graceful fallback to verified Gate 0 snapshot
  }

  const totalPrev = snapshots.reduce((s, item) => s + item.previousCount, 0);
  const totalDropped = snapshots.reduce((s, item) => s + item.droppedCount, 0);
  const overallChurn =
    totalPrev > 0 ? Math.round((totalDropped / totalPrev) * 1000) / 10 : 56.5;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="max-w-3xl">
        <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.03em] text-[#1c1917] sm:text-3xl">
          2주 만에 AI 추천 음료의{" "}
          <span className="text-[#312e81] tabular-nums">{overallChurn}%</span>가
          바뀌었습니다
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#57534e] sm:text-base">
          <span className="tabular-nums">
            {compareWeek} 주 → {latestWeek} 주
          </span>{" "}
          비교 결과, 3개 핵심 질문에서 AI가 추천한 {totalPrev}개 엔티티 중{" "}
          <strong className="text-[#1c1917] tabular-nums">
            {totalDropped}개
          </strong>
          가 사라지고 새 음료가 들어왔습니다.{" "}
          {dataOrigin === "live"
            ? "(실시간 24시간 캐시 측정값)"
            : "(검증 완료 스냅샷 기준)"}
        </p>
      </header>

      <div className="mt-8 space-y-5">
        {snapshots.map((item) => (
          <article
            key={item.questionSlug}
            className="rounded-2xl border border-[#e4ddd3] bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold tracking-[-0.02em] text-[#1c1917]">
                {item.questionTextKo}
              </h2>
              <span className="rounded-lg bg-[#eef2ff] px-3 py-1 text-sm font-extrabold text-[#312e81] tabular-nums">
                2주 교체율 {item.churnRate}%
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#faf8f5] p-3.5 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-[#57534e] tabular-nums">
                  {item.previousWeek} 주
                </dt>
                <dd className="mt-0.5 font-bold tabular-nums">
                  {item.previousCount}개
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57534e]">유지</dt>
                <dd className="mt-0.5 font-bold text-[#0f766e] tabular-nums">
                  {item.stayedCount}개
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57534e]">탈락</dt>
                <dd className="mt-0.5 font-bold text-[#b9382c] tabular-nums">
                  -{item.droppedCount}개
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#57534e]">신규 진입</dt>
                <dd className="mt-0.5 font-bold text-[#312e81] tabular-nums">
                  +{item.addedCount}개
                </dd>
              </div>
            </dl>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold text-[#b9382c]">
                  목록에서 사라진 추천 예시
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.sampleDropped.map((slug) => (
                    <a
                      key={slug}
                      href={genrankEntityUrl(slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center gap-0.5 rounded-lg border border-[#fecaca] bg-[#fef2f2]/60 px-2.5 text-xs text-[#991b1b] hover:bg-[#fef2f2]"
                    >
                      {slug}
                      <ExternalArrowIcon className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-[#0f766e]">
                  새로 추천된 음료 예시
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.sampleAdded.map((slug) => (
                    <a
                      key={slug}
                      href={genrankEntityUrl(slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center gap-0.5 rounded-lg border border-[#99f6e4] bg-[#ecfdf5]/60 px-2.5 text-xs text-[#115e59] hover:bg-[#ecfdf5]"
                    >
                      {slug}
                      <ExternalArrowIcon className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#ece6dc] pt-3 text-xs">
              <Link
                href={`/question/${item.questionSlug}`}
                prefetch={false}
                className="inline-flex min-h-9 items-center font-semibold text-[#1c1917] underline"
              >
                질문 원문 감사 보기
              </Link>
              <a
                href={genrankQuestionUrl(item.questionSlug)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-0.5 font-medium text-[#312e81] underline"
              >
                GenRank 질문 원문
                <ExternalArrowIcon className="h-3.5 w-3.5" />
              </a>
              <a
                href={genrankWeekCategoryUrl(item.currentWeek, item.categoryKey)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-0.5 text-[#57534e] underline hover:text-[#1c1917]"
              >
                {item.currentWeek} 주 카테고리
                <ExternalArrowIcon className="h-3.5 w-3.5" />
              </a>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-8">
        <GenRankAttribution
          weekStart={latestWeek}
          categoryKey="products-food-coffee"
        />
      </div>
    </main>
  );
}
