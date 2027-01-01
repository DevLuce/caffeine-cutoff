import type { Metadata } from "next";
import Link from "next/link";
import { CutoffClockWorkbench } from "@/components/CutoffClockWorkbench";
import { GenRankAttribution } from "@/components/GenRankAttribution";
import { ExternalArrowIcon } from "@/components/Icons";
import { StateView, type ExplicitUiState } from "@/components/StateView";
import {
  CATEGORY_METADATA,
  CUTOFF_TIME_SLOTS,
  GATE0_HEADLINE_STATS,
  GATE0_WEEK_START,
  VERIFIED_MISLEADING_CASES,
} from "@/lib/caffeine/verified-findings";
import type { SensitivityLevel } from "@/lib/caffeine/pharmacokinetics";
import { genrankCategoryUrl, genrankQuestionUrl } from "@/lib/genrank/links";
import { CAFFEINE_CATEGORY_KEYS } from "@/lib/genrank/types";

export const metadata: Metadata = {
  title: "몇 시에 잠들까? — AI 추천 커피·차 카페인 마감 시계",
  description:
    "오후에 AI가 추천한 커피·차·에너지음료를 지금 마시면 오늘 밤 취침 시각에 체내에 남는 카페인 양과 마감 시각을 약동학 반감기 공식으로 계산합니다.",
  alternates: { canonical: "/" },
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

  return (
    <main className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-7">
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
          <span className="tabular-nums">{GATE0_WEEK_START} 주</span>{" "}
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

      {/* Primary Interactive Workbench */}
      {explicitState !== "empty" && (
        <CutoffClockWorkbench
          latestWeekStart={GATE0_WEEK_START}
          initialDrinkId={initialDrinkId}
          initialTime={initialTime}
          initialBedtime={initialBedtime}
          initialSensitivity={initialSensitivity}
          initialMorningCoffee={initialMorningCoffee}
          initialCupsRaw={initialCupsRaw}
          isSharedEntry={isSharedEntry}
        />
      )}

      {/* Real Gate 0 Audit Findings Ledger */}
      <section
        aria-labelledby="findings-heading"
        className="mt-14 border-t border-[#e4ddd3] pt-10"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2
              id="findings-heading"
              className="text-xl font-bold tracking-[-0.025em] text-[#1c1917] sm:text-2xl"
            >
              6개 AI 답변 원문 78편을 검산해 드러난 사실
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#57534e]">
              GenRank.com {GATE0_HEADLINE_STATS.weekStart} 주 전국 측정 원문에서
              커피·차·에너지음료 13개 질문을 전수 대조했습니다.
            </p>
          </div>
          <Link
            href="/audit/misleading"
            className="inline-flex min-h-11 items-center rounded-xl border border-[#cfc6b8] bg-white px-4 text-sm font-semibold text-[#1c1917] hover:bg-[#f3eee6]"
          >
            오안내 4대 증거 전체 보기
          </Link>
        </div>

        {/* Horizontal typographic ledger (not generic icon cards) */}
        <dl className="mt-6 divide-y divide-[#e4ddd3] rounded-2xl border border-[#e4ddd3] bg-white">
          <div className="grid gap-3 p-5 sm:grid-cols-[150px_1fr_auto] sm:items-center">
            <dt className="text-3xl font-extrabold tracking-[-0.03em] text-[#b9382c] tabular-nums">
              {GATE0_HEADLINE_STATS.coffeeTeaMgOmittedRate}%
            </dt>
            <dd className="text-sm leading-relaxed text-[#1c1917]">
              <strong>
                커피·차 AI 추천 답변 {GATE0_HEADLINE_STATS.coffeeTeaResponsesCount}편 중{" "}
                {GATE0_HEADLINE_STATS.coffeeTeaMgOmittedCount}편이 카페인 mg을 단 한
                글자도 적지 않았습니다.
              </strong>{" "}
              <span className="text-[#57534e]">
                일반 커피 30편과 차 24편만 놓고 보면 함량 표기율은 0%입니다.
              </span>
            </dd>
            <Link
              href="/question/coffee-brands-ko"
              prefetch={false}
              className="inline-flex min-h-10 items-center text-xs font-semibold text-[#312e81] underline decoration-[#c7d2fe] hover:decoration-[#312e81]"
            >
              원문 감사 보기
            </Link>
          </div>

          <div className="grid gap-3 p-5 sm:grid-cols-[150px_1fr_auto] sm:items-center">
            <dt className="text-3xl font-extrabold tracking-[-0.03em] text-[#5c331c] tabular-nums">
              {GATE0_HEADLINE_STATS.cafeColdBrewRtdExceed50Rate}%
            </dt>
            <dd className="text-sm leading-relaxed text-[#1c1917]">
              <strong>
                카페·콜드브루·컵커피 답변{" "}
                {GATE0_HEADLINE_STATS.cafeColdBrewRtdResponsesCount}편 중{" "}
                {GATE0_HEADLINE_STATS.cafeColdBrewRtdExceed50Count}편이 오후 4시 섭취
                시 밤 11시 50mg을 넘는 음료를 추천했습니다.
              </strong>{" "}
              <span className="text-[#57534e]">
                오전 9시 아메리카노 1잔을 더하면 오후 4시 허용 한도는 75.2mg까지
                줄어듭니다.
              </span>
            </dd>
            <Link
              href="/cutoff/16-00"
              className="inline-flex min-h-10 items-center text-xs font-semibold text-[#312e81] underline decoration-[#c7d2fe] hover:decoration-[#312e81]"
            >
              오후 4시 통과표
            </Link>
          </div>

          <div className="grid gap-3 p-5 sm:grid-cols-[150px_1fr_auto] sm:items-center">
            <dt className="text-3xl font-extrabold tracking-[-0.03em] text-[#312e81] tabular-nums">
              {GATE0_HEADLINE_STATS.weeklyChurnRate}%
            </dt>
            <dd className="text-sm leading-relaxed text-[#1c1917]">
              <strong>
                2주({GATE0_HEADLINE_STATS.compareWeek} → {GATE0_HEADLINE_STATS.weekStart})
                만에 AI 추천 음료 {GATE0_HEADLINE_STATS.weeklyTotalPrevEntities}개 중{" "}
                {GATE0_HEADLINE_STATS.weeklyTotalDroppedEntities}개가 목록에서
                사라졌습니다.
              </strong>{" "}
              <span className="text-[#57534e]">
                캡슐 커피 73.7%, 밤샘 에너지음료 50.0%, 티 브랜드 39.3% 교체.
              </span>
            </dd>
            <Link
              href="/weekly"
              prefetch={false}
              className="inline-flex min-h-10 items-center text-xs font-semibold text-[#312e81] underline decoration-[#c7d2fe] hover:decoration-[#312e81]"
            >
              주간 변동 보기
            </Link>
          </div>
        </dl>

        <div className="mt-3">
          <GenRankAttribution
            weekStart={GATE0_WEEK_START}
            categoryKey="products-food-coffee"
            compact
          />
        </div>
      </section>

      {/* 4 Verified AI Misleading Claim Dossiers */}
      <section
        aria-labelledby="misleading-heading"
        className="mt-14 border-t border-[#e4ddd3] pt-10"
      >
        <h2
          id="misleading-heading"
          className="text-xl font-bold tracking-[-0.025em] text-[#1c1917] sm:text-2xl"
        >
          저카페인·휴식 질문에서 발견된 AI 오안내 4건
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#57534e]">
          단순 함량 누락을 넘어, 실제 GenRank 답변 원문에서 공식 성분표와 정면으로
          어긋난 안내 4건을 대조했습니다.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {VERIFIED_MISLEADING_CASES.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[#e4ddd3] bg-white p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="rounded-md bg-[#fef2f2] px-2 py-0.5 font-semibold text-[#b9382c]">
                    {item.modelName}
                  </span>
                  <span className="text-[#57534e] tabular-nums">
                    {GATE0_WEEK_START} 주
                  </span>
                </div>
                <h3 className="mt-2.5 text-base font-bold leading-snug text-[#1c1917]">
                  {item.titleKo}
                </h3>
                <p className="mt-2 rounded-lg bg-[#faf8f5] px-3 py-2 text-xs leading-relaxed text-[#57534e]">
                  질문: &ldquo;{item.questionTextKo}&rdquo; — {item.aiClaimExcerptKo}
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-[#1c1917]">
                  {item.officialFactKo}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[#ece6dc] pt-3 text-xs">
                <Link
                  href={`/question/${item.questionSlug}`}
                  prefetch={false}
                  className="inline-flex min-h-9 items-center font-semibold text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                >
                  6개 AI 원문 감사
                </Link>
                <Link
                  href={`/drink/${item.relatedDrinkId}`}
                  className="inline-flex min-h-9 items-center font-semibold text-[#5c331c] underline decoration-[#d8c3ae] hover:decoration-[#5c331c]"
                >
                  마감 시각 계산
                </Link>
                <a
                  href={genrankQuestionUrl(item.questionSlug)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-0.5 font-medium text-[#312e81] underline decoration-[#c7d2fe] hover:decoration-[#312e81]"
                >
                  GenRank 원문
                  <ExternalArrowIcon className="h-3.5 w-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Category & Hourly Cutoff Navigation Hub */}
      <section
        aria-labelledby="hub-heading"
        className="mt-14 border-t border-[#e4ddd3] pt-10"
      >
        <h2
          id="hub-heading"
          className="text-xl font-bold tracking-[-0.025em] text-[#1c1917] sm:text-2xl"
        >
          카테고리별·시각별 카페인 마감표
        </h2>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {CAFFEINE_CATEGORY_KEYS.map((key) => {
            const cat = CATEGORY_METADATA[key];
            return (
              <div
                key={key}
                className="flex flex-col justify-between rounded-xl border border-[#e4ddd3] bg-white p-4"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <Link
                      href={`/category/${key}`}
                      prefetch={false}
                      className="text-base font-bold text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                    >
                      {cat.nameKo}
                    </Link>
                    <span className="text-xs text-[#57534e] tabular-nums">
                      질문 {cat.verifiedQuestionsCount}개 · 브랜드{" "}
                      {cat.verifiedBrandsCount}개
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#57534e]">
                    {cat.descriptionKo}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                  <Link
                    href={`/category/${key}`}
                    prefetch={false}
                    className="inline-flex min-h-9 items-center font-semibold text-[#5c331c] underline"
                  >
                    카테고리 마감표 열기
                  </Link>
                  <a
                    href={genrankCategoryUrl(key)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-0.5 text-[#312e81] underline"
                  >
                    GenRank.com 원본
                    <ExternalArrowIcon className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 rounded-xl border border-[#e4ddd3] bg-white p-4">
          <p className="text-sm font-semibold text-[#1c1917]">
            지금 시각 기준 밤 11시 취침 통과 음료표 바로가기
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {CUTOFF_TIME_SLOTS.map((slot) => (
              <Link
                key={slot.slug}
                href={`/cutoff/${slot.slug}`}
                className="inline-flex min-h-11 items-center rounded-lg border border-[#e4ddd3] bg-[#faf8f5] px-3 text-sm font-semibold tabular-nums text-[#1c1917] hover:bg-[#f3eee6]"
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
