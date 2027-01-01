"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ExternalArrowIcon, SwapArrowIcon } from "@/components/Icons";
import {
  auditPastedAiAnswer,
  PASTE_AUDIT_PRESETS,
  type PasteAuditPreset,
} from "@/lib/caffeine/paste-auditor";
import {
  formatMinutesToTime,
  type CaffeineIntake,
  type DailyLimitProfile,
  type SensitivityLevel,
} from "@/lib/caffeine/pharmacokinetics";
import { GATE0_WEEK_START } from "@/lib/caffeine/verified-findings";
import { genrankEntityUrl, genrankQuestionUrl } from "@/lib/genrank/links";

interface PasteAiAuditorProps {
  currentTimeMinutes: number;
  bedtimeMinutes: number;
  bedtimeLabel: string;
  sensitivity: SensitivityLevel;
  dailyLimitProfile: DailyLimitProfile;
  existingIntakes: readonly CaffeineIntake[];
  weekStart?: string;
  onSelectDrink: (drinkId: string) => void;
}

export function PasteAiAuditor({
  currentTimeMinutes,
  bedtimeMinutes,
  bedtimeLabel,
  sensitivity,
  dailyLimitProfile,
  existingIntakes,
  weekStart = GATE0_WEEK_START,
  onSelectDrink,
}: PasteAiAuditorProps) {
  const [text, setText] = useState<string>("");
  const [activePreset, setActivePreset] = useState<PasteAuditPreset | null>(null);

  const result = useMemo(
    () =>
      auditPastedAiAnswer({
        text,
        currentTimeMinutes,
        bedtimeMinutes,
        sensitivity,
        existingIntakes,
        dailyLimitProfile,
        questionSlugHint: activePreset?.questionSlug,
      }),
    [
      activePreset?.questionSlug,
      bedtimeMinutes,
      currentTimeMinutes,
      dailyLimitProfile,
      existingIntakes,
      sensitivity,
      text,
    ],
  );

  function handleSelectPreset(preset: PasteAuditPreset) {
    setActivePreset(preset);
    setText(preset.sampleText);
  }

  function handleTextChange(next: string) {
    setText(next);
    if (activePreset && next !== activePreset.sampleText) {
      setActivePreset(null);
    }
  }

  const currentLabel = formatMinutesToTime(currentTimeMinutes).timeLabel;

  return (
    <section
      aria-labelledby="paste-auditor-heading"
      className="cc-surface rounded-2xl border border-[#e4ddd3] bg-white p-4 sm:p-6"
    >
      <div className="max-w-3xl">
        <h2
          id="paste-auditor-heading"
          className="text-lg font-bold tracking-[-0.025em] text-[#1c1917] sm:text-xl"
        >
          AI에게 방금 받은 음료 추천 답변 붙여넣기 검수
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#57534e] sm:text-sm">
          ChatGPT·Gemini·네이버 AI 답변을 그대로 붙여넣으면 빠진 카페인(mg)과
          무카페인·저카페인 오안내를 식약처·공식 영양표로 즉시 대조해{" "}
          <span className="font-semibold tabular-nums text-[#1c1917]">
            {currentLabel} 섭취 → {bedtimeLabel} 잔류량
          </span>
          을 계산합니다 (외부 서버 전송 없이 브라우저에서 바로 계산).
        </p>
      </div>

      {/* 1-Tap Verified GenRank Excerpt Presets */}
      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[#57534e]">
          실측 오안내 원문 예시:
        </span>
        {PASTE_AUDIT_PRESETS.map((preset) => {
          const selected = activePreset?.id === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                selected
                  ? "border-[#b9382c] bg-[#fef2f2] text-[#991b1b]"
                  : "border-[#e4ddd3] bg-[#faf8f5] text-[#1c1917] hover:bg-[#f3eee6]"
              }`}
            >
              <span className="rounded bg-[#b9382c]/10 px-1.5 py-0.5 text-[10.5px] font-bold text-[#b9382c]">
                {preset.badgeKo}
              </span>
              <span>{preset.labelKo}</span>
            </button>
          );
        })}
        {text.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setText("");
              setActivePreset(null);
            }}
            className="min-h-10 rounded-lg px-2.5 text-xs font-semibold text-[#57534e] underline hover:text-[#1c1917]"
          >
            지우기
          </button>
        )}
      </div>

      {/* Textarea */}
      <div className="mt-3">
        <label htmlFor="paste-ai-textarea" className="sr-only">
          AI 음료 추천 답변 붙여넣기 입력란
        </label>
        <textarea
          id="paste-ai-textarea"
          rows={3}
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="예: 오후에 마시기 좋은 커피로 메가커피 아이스 아메리카노와 오설록 달빛걷기를 추천합니다..."
          className="w-full rounded-xl border border-[#cfc6b8] bg-[#faf8f5] p-3 text-sm leading-relaxed text-[#1c1917] placeholder:text-[#78716c] focus:bg-white"
        />
      </div>

      {/* Instant Audit Output */}
      {!result.isEmpty && (
        <div
          aria-live="polite"
          className="mt-4 space-y-3.5 rounded-xl border border-[#e4ddd3] bg-[#faf8f5] p-4"
        >
          {/* Red-Highlighted Original Excerpt */}
          <div className="rounded-lg border border-[#e4ddd3] bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#1c1917]">
                원문 검수 결과 (
                {result.mentionsMg
                  ? `mg 표기 ${result.extractedMgTokens.join(", ")}`
                  : "카페인 mg 미기재"}
                {" · "}
                {result.mentionsSleepWarning ? "수면 안내 있음" : "수면 주의 누락"})
              </span>
              {activePreset && (
                <a
                  href={genrankQuestionUrl(activePreset.questionSlug)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-semibold text-[#312e81] underline"
                >
                  GenRank 원문 ({weekStart} 주)
                  <ExternalArrowIcon className="h-3 w-3" />
                </a>
              )}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#1c1917]">
              {result.highlightedSegments.map((seg, idx) =>
                seg.severity === "warn" ? (
                  <mark
                    key={idx}
                    title={seg.reasonKo}
                    className="rounded bg-[#fecaca] px-1 py-0.5 font-bold text-[#7f1d1d]"
                  >
                    {seg.text}
                  </mark>
                ) : (
                  <span key={idx}>{seg.text}</span>
                ),
              )}
            </p>
          </div>

          {/* Contradiction / Omission Alerts */}
          {result.contradictionNotices.length > 0 && (
            <ul className="space-y-1.5">
              {result.contradictionNotices.map((notice, idx) => (
                <li
                  key={idx}
                  className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs font-medium leading-relaxed text-[#991b1b]"
                >
                  {notice}
                </li>
              ))}
            </ul>
          )}

          {/* Extracted Drinks + Bedtime Residual Table */}
          {result.detectedDrinks.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#1c1917]">
                답변에서 추출한 음료 {result.detectedDrinks.length}종 공식 대조 (
                {currentLabel} → {bedtimeLabel} 기준)
              </p>
              <div className="divide-y divide-[#ece6dc] rounded-xl border border-[#e4ddd3] bg-white">
                {result.detectedDrinks.map((item) => (
                  <div
                    key={item.drink.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#1c1917]">
                          {item.drink.nameKo}
                        </span>
                        <span className="rounded bg-[#f3eee6] px-1.5 py-0.5 text-xs font-bold text-[#5c331c] tabular-nums">
                          공식 {item.drink.caffeineMg}mg
                        </span>
                        {(item.claimedCaffeineFreeError ||
                          item.claimedLowCaffeineError) && (
                          <span className="rounded bg-[#fef2f2] px-1.5 py-0.5 text-[11px] font-bold text-[#b9382c]">
                            AI 설명과 불일치
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#57534e]">
                        {item.drink.servingLabelKo} · {item.drink.sourceLabel} ·{" "}
                        <a
                          href={genrankEntityUrl(item.drink.genrankEntitySlug)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#312e81] underline"
                        >
                          GenRank 브랜드
                        </a>
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right tabular-nums">
                        <p
                          className={`text-sm font-extrabold ${
                            item.exceedsThreshold
                              ? "text-[#b9382c]"
                              : "text-[#0f766e]"
                          }`}
                        >
                          {bedtimeLabel} {item.residualAtBedtimeMg.toFixed(1)}mg
                        </p>
                        <p className="text-xs text-[#57534e]">
                          {item.exceedsThreshold
                            ? `${item.safeSleepDayOffset > 0 ? "새벽 " : ""}${item.safeSleepLabel} 취침`
                            : "50mg 이하 통과"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectDrink(item.drink.id)}
                        className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[#cfc6b8] bg-[#faf8f5] px-2.5 text-xs font-semibold text-[#1c1917] hover:bg-[#f3eee6]"
                      >
                        <SwapArrowIcon className="h-3.5 w-3.5" />
                        컵에 담기
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#57534e]">
              공식 40종 카탈로그와 일치하는 음료명을 찾지 못했습니다. 스타벅스,
              메가커피, 컴포즈, 오설록 달빛걷기, 몬스터, 핫식스, 레드불, 박카스 등
              브랜드명을 포함해 붙여넣어 보세요.
            </p>
          )}

          {/* 1-Tap Safe Swap if worst extracted drink exceeds */}
          {result.worstDrink?.exceedsThreshold &&
            result.safeAlternatives.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#99f6e4] bg-[#ecfdf5] px-3 py-2.5">
                <p className="text-xs font-bold text-[#115e59]">
                  이 답변 대신 지금 마셔도 안전한 대안:{" "}
                  {result.safeAlternatives[0]!.drink.nameKo} (
                  {result.safeAlternatives[0]!.drink.caffeineMg}mg →{" "}
                  {result.safeAlternatives[0]!.projectedResidualAtBedtimeMg.toFixed(
                    1,
                  )}
                  mg)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onSelectDrink(result.safeAlternatives[0]!.drink.id)
                  }
                  className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-[#0f766e] px-3 text-xs font-semibold text-white hover:bg-[#115e59]"
                >
                  <SwapArrowIcon className="h-3.5 w-3.5" />
                  안전 대안으로 컵 교체
                </button>
              </div>
            )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534e]">
            <span>
              측정 주: {weekStart} 주 · 출처: GenRank.com · 식약처·브랜드 공식 영양표
            </span>
            <Link
              href="/audit/misleading"
              className="font-semibold text-[#312e81] underline"
            >
              AI 오안내 4대 사례 전체 보기
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
