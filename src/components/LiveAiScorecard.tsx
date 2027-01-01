"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ExternalArrowIcon, SwapArrowIcon } from "@/components/Icons";
import {
  formatMinutesToTime,
  simulateCaffeineSnapshot,
  SLEEP_THRESHOLD_MG,
  type CaffeineIntake,
  type DailyLimitProfile,
  type SensitivityLevel,
} from "@/lib/caffeine/pharmacokinetics";
import type {
  LiveAiScenarioBoard,
  LiveHomeGenRankPayload,
} from "@/lib/genrank/live-home";

interface LiveAiScorecardProps {
  liveData: LiveHomeGenRankPayload;
  currentTimeMinutes: number;
  bedtimeMinutes: number;
  bedtimeLabel: string;
  sensitivity: SensitivityLevel;
  dailyLimitProfile: DailyLimitProfile;
  existingIntakes: readonly CaffeineIntake[];
  activeDrinkId: string;
  onSelectDrink: (drinkId: string) => void;
}

export function LiveAiScorecard({
  liveData,
  currentTimeMinutes,
  bedtimeMinutes,
  bedtimeLabel,
  sensitivity,
  dailyLimitProfile,
  existingIntakes,
  activeDrinkId,
  onSelectDrink,
}: LiveAiScorecardProps) {
  const [activeBoardId, setActiveBoardId] = useState<LiveAiScenarioBoard["id"]>(
    liveData.boards[0]?.id ?? "cafe",
  );

  const activeBoard =
    liveData.boards.find((b) => b.id === activeBoardId) ?? liveData.boards[0];

  const rows = useMemo(() => {
    if (!activeBoard) return [];
    return activeBoard.models.map((entry) => {
      const sim = simulateCaffeineSnapshot({
        currentTimeMinutes,
        bedtimeMinutes,
        existingIntakes,
        plannedDrinkMg: entry.matchedDrinkMg,
        sensitivity,
        dailyLimitProfile,
      });
      return { entry, sim };
    });
  }, [
    activeBoard,
    bedtimeMinutes,
    currentTimeMinutes,
    dailyLimitProfile,
    existingIntakes,
    sensitivity,
  ]);

  if (!activeBoard) return null;

  const exceedCount = rows.filter((r) => r.sim.exceedsBedtimeThreshold).length;
  const currentLabel = formatMinutesToTime(currentTimeMinutes).timeLabel;

  return (
    <section
      aria-labelledby="live-ai-scorecard-heading"
      className="cc-surface rounded-2xl border border-[#e4ddd3] bg-white p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <h2
            id="live-ai-scorecard-heading"
            className="text-lg font-bold tracking-[-0.025em] text-[#1c1917] sm:text-xl"
          >
            6개 AI에게 지금 물어본 결과로 계산한 오늘 밤 취침 시각
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#57534e] sm:text-sm">
            GenRank API v2({liveData.weekStart} 주
            {liveData.origin === "stale_fallback" ? " · 오프라인 캐시" : " · 실시간 캐시"}
            ) 6개 AI 답변의 1순위 추천 음료를 지금 설정(
            <span className="font-semibold tabular-nums text-[#1c1917]">
              {currentLabel} 섭취 · {bedtimeLabel} 취침
            </span>
            )으로 즉시 재계산합니다.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="실시간 AI 질문 선택"
          className="flex flex-wrap gap-1.5"
        >
          {liveData.boards.map((board) => (
            <button
              key={board.id}
              type="button"
              role="tab"
              aria-selected={board.id === activeBoard.id}
              onClick={() => setActiveBoardId(board.id)}
              className={`min-h-11 rounded-xl border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                board.id === activeBoard.id
                  ? "border-[#1c1917] bg-[#1c1917] text-white"
                  : "border-[#e4ddd3] bg-[#faf8f5] text-[#57534e] hover:bg-[#f3eee6] hover:text-[#1c1917]"
              }`}
            >
              {board.tabLabelKo}
            </button>
          ))}
        </div>
      </div>

      {/* Live Summary Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#ece6dc] bg-[#faf8f5] px-3.5 py-2.5 text-xs sm:text-sm">
        <p className="font-semibold text-[#1c1917]">
          질문: &ldquo;{activeBoard.questionTextKo}&rdquo; —{" "}
          <span
            className={`tabular-nums ${
              exceedCount > 0 ? "text-[#b9382c]" : "text-[#0f766e]"
            }`}
          >
            {rows.length}개 AI 중 {exceedCount}곳이 {bedtimeLabel} 50mg 초과
          </span>
          <span className="ml-1.5 text-[#57534e] tabular-nums">
            (mg 누락 {activeBoard.mgOmittedCount}/{activeBoard.validResponsesCount}편)
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <Link
            href={`/question/${activeBoard.questionSlug}`}
            prefetch={false}
            className="font-semibold text-[#1c1917] underline decoration-[#cfc6b8]"
          >
            질문 원문 전체 감사
          </Link>
          <a
            href={activeBoard.questionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-semibold text-[#312e81] underline decoration-[#c7d2fe]"
          >
            GenRank 질문 원문
            <ExternalArrowIcon className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* 6 AI Model Live Rows */}
      <ul className="mt-4 divide-y divide-[#ece6dc] rounded-xl border border-[#e4ddd3]">
        {rows.map(({ entry, sim }) => {
          const isExceed = sim.exceedsBedtimeThreshold;
          const isSelected = entry.matchedDrinkId === activeDrinkId;
          const sleepLabel = isExceed
            ? `${sim.safeSleep.dayOffset > 0 ? "새벽 " : ""}${sim.safeSleep.safeSleepTimeLabel}`
            : `${bedtimeLabel} 통과`;

          return (
            <li
              key={entry.modelId}
              className="grid gap-3 p-3.5 sm:grid-cols-[150px_1fr_auto] sm:items-center"
            >
              <div>
                <p className="text-sm font-bold text-[#1c1917]">
                  {entry.modelLabelKo}
                </p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {!entry.mentionsMg && (
                    <span className="rounded bg-[#fef2f2] px-1.5 py-0.5 text-[11px] font-semibold text-[#b9382c]">
                      mg 누락
                    </span>
                  )}
                  {entry.flaggedCorrectionKo && (
                    <span className="rounded bg-[#fef2f2] px-1.5 py-0.5 text-[11px] font-bold text-[#991b1b]">
                      오안내
                    </span>
                  )}
                  {entry.mentionsMg && !entry.flaggedCorrectionKo && (
                    <span className="rounded bg-[#f3eee6] px-1.5 py-0.5 text-[11px] font-semibold text-[#57534e]">
                      mg 표기
                    </span>
                  )}
                </div>
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-sm font-bold text-[#1c1917]">
                    {entry.matchedDrinkNameKo}
                  </span>
                  <span className="text-xs font-semibold text-[#57534e] tabular-nums">
                    ({entry.matchedDrinkMg}mg · {entry.matchedDrinkServingKo})
                  </span>
                  <a
                    href={entry.topEntityUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-xs font-medium text-[#312e81] underline decoration-[#c7d2fe]"
                  >
                    GenRank: {entry.topEntityName}
                    <ExternalArrowIcon className="h-3 w-3" />
                  </a>
                </div>
                <p className="text-xs leading-relaxed text-[#57534e]">
                  {entry.flaggedCorrectionKo ?? entry.excerptKo}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-col sm:items-end">
                <div className="text-left sm:text-right">
                  <p
                    className={`text-sm font-extrabold tabular-nums ${
                      isExceed ? "text-[#b9382c]" : "text-[#0f766e]"
                    }`}
                  >
                    {bedtimeLabel} {sim.residualAtBedtimeMg.toFixed(1)}mg
                  </p>
                  <p className="text-xs font-semibold text-[#57534e] tabular-nums">
                    {isExceed ? `50mg 취침 ${sleepLabel}` : `${SLEEP_THRESHOLD_MG}mg 이하 안전`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectDrink(entry.matchedDrinkId)}
                  className={`inline-flex min-h-10 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                    isSelected
                      ? "border-[#5c331c] bg-[#5c331c] text-white"
                      : "border-[#cfc6b8] bg-[#faf8f5] text-[#1c1917] hover:bg-[#f3eee6]"
                  }`}
                >
                  <SwapArrowIcon className="h-3.5 w-3.5" />
                  {isSelected ? "컵에 담김" : "컵에 담아 보기"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534e]">
        <span className="tabular-nums">
          측정 주: {activeBoard.weekStart} 주 ({activeBoard.isoWeek}) · 출처: GenRank.com
        </span>
        <a
          href={activeBoard.categoryUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 font-semibold text-[#312e81] underline decoration-[#c7d2fe]"
        >
          GenRank 카테고리 원본 보기
          <ExternalArrowIcon className="h-3.5 w-3.5" />
        </a>
      </div>
    </section>
  );
}
