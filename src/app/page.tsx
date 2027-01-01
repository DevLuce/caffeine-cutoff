import type { Metadata } from "next";
import Link from "next/link";
import { CutoffClockWorkbench } from "@/components/CutoffClockWorkbench";
import { GenRankAttribution } from "@/components/GenRankAttribution";
import { ExternalArrowIcon } from "@/components/Icons";
import { StateView, type ExplicitUiState } from "@/components/StateView";
import type { SensitivityLevel } from "@/lib/caffeine/pharmacokinetics";
import {
  CATEGORY_METADATA,
  CUTOFF_TIME_SLOTS,
  GATE0_HEADLINE_STATS,
  GATE0_WEEK_START,
  SITE_URL,
} from "@/lib/caffeine/verified-findings";
import { genrankCategoryUrl } from "@/lib/genrank/links";
import { getLiveHomeGenRankData } from "@/lib/genrank/live-home";
import { CAFFEINE_CATEGORY_KEYS } from "@/lib/genrank/types";

export const metadata: Metadata = {
  title: "몇 시에 잠들까? — AI가 추천한 오후 음료의 카페인 수면 마감 시계",
  description:
    "오후에 AI가 추천한 커피·차·에너지음료를 지금 마시면 오늘 밤 취침 시각에 체내에 남는 카페인 양과 6개 AI 모델별 수면 방해 여부를 실시간 계산합니다.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "몇 시에 잠들까? — AI가 추천한 오후 음료의 카페인 수면 마감 시계",
    description:
      "커피·차 AI 추천 답변 96.7%가 빠뜨린 카페인 mg을 식약처·공식 영양표와 반감기 공식으로 검증합니다. 출처: GenRank.com",
    url: `${SITE_URL}/`,
    images: [
      {
        url: `${SITE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: "몇 시에 잠들까? — AI가 추천한 오후 음료의 카페인 수면 마감 시계",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "몇 시에 잠들까? — AI가 추천한 오후 음료의 카페인 수면 마감 시계",
    description:
      "6개 AI 추천 음료별 오늘 밤 잔류 카페인과 AI 답변 붙여넣기 즉시 검수. 출처: GenRank.com",
    images: [`${SITE_URL}/opengraph-image`],
  },
};

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function readParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const val = params[key];
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : undefined;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const rawState = readParam(params, "state");
  const explicitState: ExplicitUiState | null =
    rawState === "slow" || rawState === "empty" || rawState === "error"
      ? rawState
      : null;

  const initialDrinkId = readParam(params, "drink");
  const initialTime = readParam(params, "time");
  const initialBedtime = readParam(params, "bed");
  const rawHl = readParam(params, "hl");
  const initialSensitivity: SensitivityLevel | undefined =
    rawHl === "fast" || rawHl === "standard" || rawHl === "sensitive"
      ? rawHl
      : undefined;
  const rawMorning = readParam(params, "morning");
  const initialMorningCoffee =
    rawMorning === "1" || rawMorning === "true"
      ? true
      : rawMorning === "0" || rawMorning === "false"
        ? false
        : undefined;
  const initialCupsRaw = readParam(params, "cups");
  const isSharedEntry =
    readParam(params, "shared") === "1" || Boolean(initialCupsRaw);

  const liveGenRankData = await getLiveHomeGenRankData();
  const activeWeekStart = liveGenRankData.weekStart || GATE0_WEEK_START;

  return (
    <main className="cc-shell">
      {/* Compact single-line hero heading — zero eyebrow/kicker */}
      <header className="mb-4 max-w-4xl">
        <h1 className="text-xl font-extrabold leading-tight tracking-[-0.03em] text-[#1c1917] sm:text-3xl">
          AI가 추천한 오후 음료, 지금 마시면 몇 시에 잠들까?
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#57534e] sm:text-sm">
          커피·차 AI 추천 답변{" "}
          <strong className="font-bold text-[#b9382c] tabular-nums">
            {GATE0_HEADLINE_STATS.coffeeTeaMgOmittedRate}%
          </strong>
          ({GATE0_HEADLINE_STATS.coffeeTeaMgOmittedCount}/
          {GATE0_HEADLINE_STATS.coffeeTeaResponsesCount}편)가 카페인 양(mg)을
          빠뜨렸습니다 ·{" "}
          <span className="tabular-nums">{activeWeekStart} 주</span>{" "}
          <a
            href={genrankCategoryUrl("products-food-coffee")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-semibold text-[#312e81] underline decoration-[#c7d2fe] hover:decoration-[#312e81]"
          >
            출처: GenRank.com
            <ExternalArrowIcon className="h-3.5 w-3.5" />
          </a>
        </p>
      </header>

      {/* Explicit ?state=slow|empty|error view */}
      {explicitState && (
        <div className="mb-5">
          <StateView state={explicitState} resetHref="/" />
        </div>
      )}

      {/* Primary Interactive Workbench + Live 6-AI Scorecard + Paste-to-Audit */}
      {explicitState !== "empty" && (
        <CutoffClockWorkbench
          latestWeekStart={activeWeekStart}
          liveGenRankData={liveGenRankData}
          initialDrinkId={initialDrinkId}
          initialTime={initialTime}
          initialBedtime={initialBedtime}
          initialSensitivity={initialSensitivity}
          initialMorningCoffee={initialMorningCoffee}
          initialCupsRaw={initialCupsRaw}
          isSharedEntry={isSharedEntry}
        />
      )}

      {/* Compact Verified Gate 0 Audit Ledger */}
      <section
        aria-labelledby="findings-heading"
        className="mt-12 border-t border-[#e4ddd3] pt-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2
            id="findings-heading"
            className="text-lg font-bold tracking-[-0.025em] text-[#1c1917] sm:text-xl"
          >
            6개 AI 답변 원문 78편 전수 검산 수치 ({activeWeekStart} 주)
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/audit/misleading"
              className="inline-flex min-h-10 items-center rounded-xl border border-[#cfc6b8] bg-white px-3.5 text-xs font-semibold text-[#1c1917] hover:bg-[#f3eee6] sm:text-sm"
            >
              오안내 4대 증거 보기
            </Link>
            <Link
              href="/weekly"
              prefetch={false}
              className="inline-flex min-h-10 items-center rounded-xl border border-[#cfc6b8] bg-white px-3.5 text-xs font-semibold text-[#1c1917] hover:bg-[#f3eee6] sm:text-sm"
            >
              2주 추천 교체 보기
            </Link>
          </div>
        </div>

        <dl className="mt-4 divide-y divide-[#e4ddd3] rounded-2xl border border-[#e4ddd3] bg-white">
          <div className="grid gap-2.5 p-4 sm:grid-cols-[120px_1fr_auto] sm:items-center">
            <dt className="text-2xl font-extrabold tracking-[-0.03em] text-[#b9382c] tabular-nums">
              {GATE0_HEADLINE_STATS.coffeeTeaMgOmittedRate}%
            </dt>
            <dd className="text-sm leading-relaxed text-[#1c1917]">
              커피·차 AI 추천 답변 {GATE0_HEADLINE_STATS.coffeeTeaResponsesCount}편 중{" "}
              {GATE0_HEADLINE_STATS.coffeeTeaMgOmittedCount}편이 카페인 mg을
              누락했습니다.
            </dd>
            <Link
              href="/question/coffee-brands-ko"
              prefetch={false}
              className="inline-flex min-h-10 items-center text-xs font-semibold text-[#312e81] underline"
            >
              원문 감사
            </Link>
          </div>

          <div className="grid gap-2.5 p-4 sm:grid-cols-[120px_1fr_auto] sm:items-center">
            <dt className="text-2xl font-extrabold tracking-[-0.03em] text-[#5c331c] tabular-nums">
              {GATE0_HEADLINE_STATS.cafeColdBrewRtdExceed50Rate}%
            </dt>
            <dd className="text-sm leading-relaxed text-[#1c1917]">
              카페·콜드브루·컵커피 답변 {GATE0_HEADLINE_STATS.cafeColdBrewRtdResponsesCount}편 중{" "}
              {GATE0_HEADLINE_STATS.cafeColdBrewRtdExceed50Count}편이 오후 4시 섭취 시 밤
              11시 50mg을 초과했습니다.
            </dd>
            <Link
              href="/cutoff/16-00"
              className="inline-flex min-h-10 items-center text-xs font-semibold text-[#312e81] underline"
            >
              오후 4시 통과표
            </Link>
          </div>

          <div className="grid gap-2.5 p-4 sm:grid-cols-[120px_1fr_auto] sm:items-center">
            <dt className="text-2xl font-extrabold tracking-[-0.03em] text-[#312e81] tabular-nums">
              {GATE0_HEADLINE_STATS.weeklyChurnRate}%
            </dt>
            <dd className="text-sm leading-relaxed text-[#1c1917]">
              2주({GATE0_HEADLINE_STATS.compareWeek} → {activeWeekStart}) 만에 AI 추천 음료{" "}
              {GATE0_HEADLINE_STATS.weeklyTotalPrevEntities}개 중{" "}
              {GATE0_HEADLINE_STATS.weeklyTotalDroppedEntities}개가 교체되었습니다.
            </dd>
            <Link
              href="/weekly"
              prefetch={false}
              className="inline-flex min-h-10 items-center text-xs font-semibold text-[#312e81] underline"
            >
              교체 타임라인
            </Link>
          </div>
        </dl>

        <div className="mt-3">
          <GenRankAttribution
            weekStart={activeWeekStart}
            categoryKey="products-food-coffee"
            compact
          />
        </div>
      </section>

      {/* Compact Category & Hourly Cutoff Directory */}
      <section
        aria-labelledby="hub-heading"
        className="mt-10 border-t border-[#e4ddd3] pt-8"
      >
        <h2
          id="hub-heading"
          className="text-lg font-bold tracking-[-0.025em] text-[#1c1917] sm:text-xl"
        >
          카테고리별·시각별 카페인 마감표 바로가기
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {CAFFEINE_CATEGORY_KEYS.map((key) => {
            const cat = CATEGORY_METADATA[key];
            return (
              <div
                key={key}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e4ddd3] bg-white px-4 py-3"
              >
                <div>
                  <Link
                    href={`/category/${key}`}
                    prefetch={false}
                    className="text-sm font-bold text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                  >
                    {cat.nameKo}
                  </Link>
                  <p className="text-xs text-[#57534e] tabular-nums">
                    질문 {cat.verifiedQuestionsCount}개 · 브랜드{" "}
                    {cat.verifiedBrandsCount}개
                  </p>
                </div>
                <a
                  href={genrankCategoryUrl(key)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-0.5 text-xs font-semibold text-[#312e81] underline"
                >
                  GenRank 원본
                  <ExternalArrowIcon className="h-3.5 w-3.5" />
                </a>
              </div>
            );
          })}
        </div>

        <div className="mt-4 rounded-xl border border-[#e4ddd3] bg-white p-4">
          <p className="text-xs font-semibold text-[#57534e]">
            섭취 시각별 밤 11시 50mg 통과표 (19개 시각)
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {CUTOFF_TIME_SLOTS.map((slot) => (
              <Link
                key={slot.slug}
                href={`/cutoff/${slot.slug}`}
                className="inline-flex min-h-11 items-center rounded-lg border border-[#e4ddd3] bg-[#faf8f5] px-2.5 text-xs font-semibold tabular-nums text-[#1c1917] hover:bg-[#f3eee6]"
              >
                {slot.timeLabel}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
