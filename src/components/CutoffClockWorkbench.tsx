"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CaffeineCupSvg } from "@/components/CaffeineCupSvg";
import { CaffeineCurveSvg } from "@/components/CaffeineCurveSvg";
import { GenRankAttribution } from "@/components/GenRankAttribution";
import {
  BookmarkSaveIcon,
  CalendarAlarmIcon,
  HeartPulseIcon,
  ShareLinkIcon,
  SwapArrowIcon,
} from "@/components/Icons";
import {
  DRINK_CATALOG,
  findSafeAlternatives,
  getDrinkById,
  type DrinkCatalogItem,
} from "@/lib/caffeine/catalog";
import { generateCutoffAlarmIcs } from "@/lib/caffeine/ics";
import {
  formatMinutesToTime,
  parseTimeToMinutes,
  SENSITIVITY_PRESETS,
  simulateCaffeineSnapshot,
  SLEEP_THRESHOLD_MG,
  type SensitivityLevel,
} from "@/lib/caffeine/pharmacokinetics";
import { GATE0_WEEK_START } from "@/lib/caffeine/verified-findings";

const STORAGE_KEY = "caffeine-cutoff-profile-v1";

type FilterTab = "coffee" | "tea" | "energy" | "safe";

interface SavedProfile {
  drinkId: string;
  bedtime: string;
  sensitivity: SensitivityLevel;
  morningCoffee: boolean;
  lastSeenWeekStart: string;
  savedAt: string;
}

export interface CutoffClockWorkbenchProps {
  latestWeekStart?: string;
  initialDrinkId?: string;
  initialTime?: string;
  initialBedtime?: string;
  initialSensitivity?: SensitivityLevel;
  initialMorningCoffee?: boolean;
}

const TIME_PRESETS = [
  { label: "14:00", value: "14:00" },
  { label: "16:00", value: "16:00" },
  { label: "18:00", value: "18:00" },
  { label: "20:00", value: "20:00" },
] as const;

const BEDTIME_PRESETS = [
  { label: "22:00", value: "22:00" },
  { label: "23:00", value: "23:00" },
  { label: "00:00", value: "00:00" },
  { label: "01:00", value: "01:00" },
] as const;

const FILTER_TABS: ReadonlyArray<{ id: FilterTab; label: string }> = [
  { id: "coffee", label: "커피·카페" },
  { id: "tea", label: "차(티)" },
  { id: "energy", label: "에너지음료" },
  { id: "safe", label: "디카페인·허브티" },
];

function getCurrentKstHHMM(): string {
  const now = new Date();
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const kst = new Date(kstMs);
  const hh = String(kst.getUTCHours()).padStart(2, "0");
  const mm = String(kst.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function filterDrinksByTab(tab: FilterTab): DrinkCatalogItem[] {
  if (tab === "coffee") {
    return DRINK_CATALOG.filter(
      (d) =>
        (d.categoryKey === "places-cafes" || d.categoryKey === "products-food-coffee") &&
        d.drinkType !== "decaf",
    );
  }
  if (tab === "tea") {
    return DRINK_CATALOG.filter(
      (d) => d.categoryKey === "products-food-tea" && !d.isCaffeineFree,
    );
  }
  if (tab === "energy") {
    return DRINK_CATALOG.filter(
      (d) => d.categoryKey === "products-food-energy-drinks" && !d.isCaffeineFree,
    );
  }
  return DRINK_CATALOG.filter(
    (d) => d.isCaffeineFree || d.drinkType === "decaf" || d.caffeineMg <= 26,
  );
}

export function CutoffClockWorkbench({
  latestWeekStart = GATE0_WEEK_START,
  initialDrinkId,
  initialTime,
  initialBedtime,
  initialSensitivity,
  initialMorningCoffee,
}: CutoffClockWorkbenchProps) {
  const resolvedInitialDrink =
    (initialDrinkId ? getDrinkById(initialDrinkId) : undefined) ??
    getDrinkById("mega-ice-americano") ??
    DRINK_CATALOG[0]!;

  const [selectedDrinkId, setSelectedDrinkId] = useState<string>(resolvedInitialDrink.id);
  const [activeTab, setActiveTab] = useState<FilterTab>(() => {
    if (resolvedInitialDrink.isCaffeineFree || resolvedInitialDrink.drinkType === "decaf") {
      return "safe";
    }
    if (resolvedInitialDrink.categoryKey === "products-food-tea") return "tea";
    if (resolvedInitialDrink.categoryKey === "products-food-energy-drinks") return "energy";
    return "coffee";
  });
  const [timeStr, setTimeStr] = useState<string>(initialTime ?? "16:00");
  const [bedtimeStr, setBedtimeStr] = useState<string>(initialBedtime ?? "23:00");
  const [sensitivity, setSensitivity] = useState<SensitivityLevel>(
    initialSensitivity ?? "standard",
  );
  const [morningCoffee, setMorningCoffee] = useState<boolean>(
    initialMorningCoffee ?? false,
  );
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [hasSavedProfile, setHasSavedProfile] = useState<boolean>(false);
  const [showAllChips, setShowAllChips] = useState<boolean>(false);
  const [weekUpdateBanner, setWeekUpdateBanner] = useState<string | null>(null);

  // Hydrate current KST time (unless query param locked it) and saved localStorage profile
  useEffect(() => {
    if (!initialTime) {
      setTimeStr(getCurrentKstHHMM());
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedProfile>;
      setHasSavedProfile(true);
      if (!initialDrinkId && parsed.drinkId && getDrinkById(parsed.drinkId)) {
        setSelectedDrinkId(parsed.drinkId);
      }
      if (!initialBedtime && parsed.bedtime && /^\d{2}:\d{2}$/.test(parsed.bedtime)) {
        setBedtimeStr(parsed.bedtime);
      }
      if (
        !initialSensitivity &&
        parsed.sensitivity &&
        (parsed.sensitivity === "fast" ||
          parsed.sensitivity === "standard" ||
          parsed.sensitivity === "sensitive")
      ) {
        setSensitivity(parsed.sensitivity);
      }
      if (initialMorningCoffee === undefined && typeof parsed.morningCoffee === "boolean") {
        setMorningCoffee(parsed.morningCoffee);
      }
      if (parsed.lastSeenWeekStart && parsed.lastSeenWeekStart !== latestWeekStart) {
        setWeekUpdateBanner(
          `저장 당시(${parsed.lastSeenWeekStart} 주) 이후 새 측정 주(${latestWeekStart} 주)가 발행되었습니다.`,
        );
      }
    } catch {
      // Ignore corrupt localStorage safely
    }
  }, [
    initialBedtime,
    initialDrinkId,
    initialMorningCoffee,
    initialSensitivity,
    initialTime,
    latestWeekStart,
  ]);

  const activeDrink = getDrinkById(selectedDrinkId) ?? resolvedInitialDrink;

  const currentTimeMinutes = useMemo(() => {
    try {
      return parseTimeToMinutes(timeStr);
    } catch {
      return 16 * 60;
    }
  }, [timeStr]);

  const bedtimeMinutes = useMemo(() => {
    try {
      return parseTimeToMinutes(bedtimeStr);
    } catch {
      return 23 * 60;
    }
  }, [bedtimeStr]);

  const existingIntakes = useMemo(
    () =>
      morningCoffee
        ? [{ timeMinutes: 9 * 60, caffeineMg: 150, label: "오전 9시 아메리카노 1잔" }]
        : [],
    [morningCoffee],
  );

  const simulation = useMemo(
    () =>
      simulateCaffeineSnapshot({
        currentTimeMinutes,
        bedtimeMinutes,
        existingIntakes,
        plannedDrinkMg: activeDrink.caffeineMg,
        sensitivity,
      }),
    [activeDrink.caffeineMg, bedtimeMinutes, currentTimeMinutes, existingIntakes, sensitivity],
  );

  const safeAlternatives = useMemo(
    () =>
      findSafeAlternatives({
        currentTimeMinutes,
        bedtimeMinutes,
        existingIntakes,
        halfLifeHours: simulation.halfLifeHours,
        excludeDrinkId: activeDrink.id,
        preferredCategoryKey: activeDrink.categoryKey,
        limit: 3,
      }),
    [
      activeDrink.categoryKey,
      activeDrink.id,
      bedtimeMinutes,
      currentTimeMinutes,
      existingIntakes,
      simulation.halfLifeHours,
    ],
  );

  const tabDrinks = useMemo(() => filterDrinksByTab(activeTab), [activeTab]);

  function showToast(msg: string) {
    setFeedbackMsg(msg);
  }

  function handleDownloadIcs() {
    const cutoffMinutes =
      simulation.cutoff.cutoffAbsMinutes !== null
        ? simulation.cutoff.cutoffAbsMinutes
        : Math.max(0, bedtimeMinutes - 8 * 60);

    const icsText = generateCutoffAlarmIcs({
      cutoffTimeMinutes: cutoffMinutes,
      bedtimeMinutes,
      drinkNameKo: activeDrink.nameKo,
      drinkCaffeineMg: activeDrink.caffeineMg,
      sensitivityLabelKo: SENSITIVITY_PRESETS[sensitivity].labelKo,
      reminderLeadMinutes: 15,
      siteUrl:
        typeof window !== "undefined"
          ? `${window.location.origin}/drink/${activeDrink.id}`
          : undefined,
    });

    const blob = new Blob([icsText], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `caffeine-cutoff-${activeDrink.id}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("오늘의 마지막 커피 마감 알람(.ics)을 내려받았습니다.");
  }

  async function handleCopyShareLink() {
    const params = new URLSearchParams({
      drink: activeDrink.id,
      time: timeStr,
      bed: bedtimeStr,
      hl: sensitivity,
      morning: morningCoffee ? "1" : "0",
    });
    const shareUrl = `${window.location.origin}/?${params.toString()}`;
    window.history.replaceState(null, "", `/?${params.toString()}`);

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("오후 커피 경고장 링크를 복사했습니다. 열어보면 지금 상태가 그대로 복원됩니다.");
    } catch {
      showToast(`공유 주소가 주소창에 반영되었습니다: ${shareUrl}`);
    }
  }

  function handleSaveProfile() {
    const payload: SavedProfile = {
      drinkId: activeDrink.id,
      bedtime: bedtimeStr,
      sensitivity,
      morningCoffee,
      lastSeenWeekStart: latestWeekStart,
      savedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setHasSavedProfile(true);
      setWeekUpdateBanner(null);
      showToast(
        `내 카페인 시계(취침 ${bedtimeStr}, ${SENSITIVITY_PRESETS[sensitivity].labelKo})를 저장했습니다.`,
      );
    } catch {
      showToast("브라우저 저장소가 비활성화되어 저장하지 못했습니다.");
    }
  }

  function handlePulseVibration() {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate([45, 70, 45, 160, 45, 70, 45]);
      showToast(
        `밤 ${simulation.bedtimeTimeLabel} 체내 ${simulation.residualAtBedtimeMg.toFixed(1)}mg 각성 박동 진동을 재생했습니다.`,
      );
    } else {
      showToast(
        "현재 기기는 진동 API를 지원하지 않습니다. 모바일 브라우저에서 두근거림 박동을 체감할 수 있습니다.",
      );
    }
  }

  function handleSwapSafeDrink(drink: DrinkCatalogItem) {
    setSelectedDrinkId(drink.id);
    if (drink.isCaffeineFree || drink.drinkType === "decaf") {
      setActiveTab("safe");
    }
    showToast(`${drink.nameKo} (${drink.caffeineMg}mg)로 교체했습니다.`);
  }

  const exceeds = simulation.exceedsBedtimeThreshold;
  const currentTimeFormatted = formatMinutesToTime(currentTimeMinutes).timeLabel;
  const safeSleepPrefix =
    simulation.safeSleep.dayOffset > 0 ? "다음 날 새벽 " : "";

  return (
    <section aria-label="카페인 마감 시계 계산기" className="space-y-6">
      {weekUpdateBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#c7d2fe] bg-[#eef2ff] px-4 py-3 text-sm text-[#1e1b4b]">
          <p className="font-medium">{weekUpdateBanner}</p>
          <Link
            href="/weekly"
            prefetch={false}
            className="inline-flex min-h-10 items-center rounded-lg bg-[#312e81] px-3.5 text-xs font-semibold text-white hover:bg-[#1e1b4b]"
          >
            2주간 AI 추천 변동 확인
          </Link>
        </div>
      )}

      {/* Primary interactive workbench */}
      <div className="rounded-2xl border border-[#e4ddd3] bg-white p-4 sm:p-6">
        {/* Top control row: Time + Bedtime + Sensitivity */}
        <div className="grid gap-4 border-b border-[#ece6dc] pb-5 lg:grid-cols-3">
          {/* Drinking Time */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="drink-time-input"
                className="text-xs font-semibold text-[#57534e]"
              >
                마시는 시각 (KST)
              </label>
              <button
                type="button"
                onClick={() => setTimeStr(getCurrentKstHHMM())}
                className="min-h-8 rounded-md px-2 text-xs font-semibold text-[#5c331c] underline decoration-[#d8c3ae] hover:bg-[#f3eee6]"
              >
                지금 시각 맞추기
              </button>
            </div>
            <div className="mt-2 space-y-1.5">
              <div className="grid grid-cols-4 gap-1.5">
                {TIME_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setTimeStr(preset.value)}
                    className={`min-h-11 rounded-lg border px-1 text-xs font-semibold tabular-nums transition-colors sm:px-2 sm:text-sm ${
                      timeStr === preset.value
                        ? "border-[#1c1917] bg-[#1c1917] text-white"
                        : "border-[#e4ddd3] bg-[#faf8f5] text-[#1c1917] hover:bg-[#f3eee6]"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <input
                id="drink-time-input"
                type="time"
                value={timeStr}
                onChange={(e) => setTimeStr(e.target.value)}
                aria-label="마시는 시각 직접 입력"
                className="min-h-11 w-full rounded-lg border border-[#cfc6b8] bg-white px-2.5 text-sm font-semibold tabular-nums text-[#1c1917]"
              />
            </div>
          </div>

          {/* Bedtime */}
          <div>
            <span className="block text-xs font-semibold text-[#57534e]">
              목표 취침 시각
            </span>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {BEDTIME_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setBedtimeStr(preset.value)}
                  className={`min-h-11 rounded-lg border px-1 text-xs font-semibold tabular-nums transition-colors sm:px-2 sm:text-sm ${
                    bedtimeStr === preset.value
                      ? "border-[#312e81] bg-[#312e81] text-white"
                      : "border-[#e4ddd3] bg-[#faf8f5] text-[#1c1917] hover:bg-[#f3eee6]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sensitivity */}
          <div>
            <span className="block text-xs font-semibold text-[#57534e]">
              카페인 민감도 (반감기)
            </span>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {(["fast", "standard", "sensitive"] as const).map((level) => {
                const preset = SENSITIVITY_PRESETS[level];
                const shortTitle =
                  level === "fast" ? "빠름 4h" : level === "standard" ? "표준 5h" : "민감 7h";
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setSensitivity(level)}
                    title={preset.descriptionKo}
                    className={`min-h-11 rounded-lg border px-2 text-xs font-semibold tabular-nums transition-colors sm:text-sm ${
                      sensitivity === level
                        ? "border-[#5c331c] bg-[#5c331c] text-white"
                        : "border-[#e4ddd3] bg-[#faf8f5] text-[#1c1917] hover:bg-[#f3eee6]"
                    }`}
                  >
                    {shortTitle}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Cumulative morning coffee toggle */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e4ddd3] bg-[#faf8f5] px-3.5 py-2.5">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-[#1c1917]">
            <input
              type="checkbox"
              checked={morningCoffee}
              onChange={(e) => setMorningCoffee(e.target.checked)}
              className="h-5 w-5 accent-[#5c331c]"
            />
            <span>
              오전 9시 아메리카노 1잔(150mg) 이미 마심
              <span className="ml-1.5 text-xs text-[#57534e] tabular-nums">
                {morningCoffee
                  ? `(취침 시 기존 잔류 +${simulation.residualAtBedtimeWithoutPlannedMg.toFixed(1)}mg)`
                  : "(누적 시 오후 허용 한도 급감)"}
              </span>
            </span>
          </label>
          <span className="text-xs font-semibold text-[#57534e] tabular-nums">
            식약처 1일 권고량(400mg)의 {simulation.dailyLimit.percent}%
          </span>
        </div>

        {/* Main visual result: Cup + Verdict + 24h Curve */}
        <div className="mt-6 grid items-center gap-6 lg:grid-cols-[260px_1fr]">
          <div className="flex flex-col items-center rounded-xl border border-[#ece6dc] bg-[#faf8f5] px-3 py-4">
            <CaffeineCupSvg
              residualAtBedtimeMg={simulation.residualAtBedtimeMg}
              thresholdMg={SLEEP_THRESHOLD_MG}
              bedtimeLabel={simulation.bedtimeTimeLabel}
              drinkType={activeDrink.drinkType}
              drinkNameKo={activeDrink.nameKo}
            />
            <Link
              href={`/drink/${activeDrink.id}`}
              className="mt-2 inline-flex min-h-9 items-center text-center text-xs font-semibold text-[#5c331c] underline decoration-[#d8c3ae] hover:decoration-[#5c331c]"
            >
              이 음료 상세·마감표 보기
            </Link>
          </div>

          <div className="space-y-4">
            {/* Primary Verdict Banner */}
            <div
              className={`rounded-xl border p-4 sm:p-5 ${
                exceeds
                  ? "border-[#fecaca] bg-[#fef2f2]"
                  : "border-[#99f6e4] bg-[#ecfdf5]"
              }`}
            >
              <p className="text-sm font-semibold text-[#57534e]">
                {activeDrink.nameKo} · {activeDrink.servingLabelKo} · 공식{" "}
                <strong className="text-[#1c1917] tabular-nums">
                  {activeDrink.caffeineMg}mg
                </strong>
              </p>

              {exceeds ? (
                <>
                  <h2 className="mt-1.5 text-xl font-bold leading-snug tracking-[-0.02em] text-[#991b1b] sm:text-2xl">
                    <span className="tabular-nums">{currentTimeFormatted}</span>에
                    마시면{" "}
                    <span className="tabular-nums">
                      {simulation.bedtimeTimeLabel}
                    </span>
                    에{" "}
                    <span className="tabular-nums">
                      {simulation.residualAtBedtimeMg.toFixed(1)}mg
                    </span>{" "}
                    남습니다
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#7f1d1d]">
                    수면 경계선(50mg)을{" "}
                    <strong className="tabular-nums">
                      +{simulation.excessAboveThresholdMg.toFixed(1)}mg
                    </strong>{" "}
                    초과해{" "}
                    <strong className="tabular-nums">
                      {safeSleepPrefix}
                      {simulation.safeSleep.safeSleepTimeLabel}
                    </strong>
                    까지 잠들기 어려울 수 있습니다 ({simulation.sleepDelay.labelKo},
                    입면 지연 예상 {simulation.sleepDelay.minMinutes}~
                    {simulation.sleepDelay.maxMinutes}분).
                  </p>
                </>
              ) : (
                <>
                  <h2 className="mt-1.5 text-xl font-bold leading-snug tracking-[-0.02em] text-[#115e59] sm:text-2xl">
                    <span className="tabular-nums">{currentTimeFormatted}</span>에
                    마셔도{" "}
                    <span className="tabular-nums">
                      {simulation.bedtimeTimeLabel}
                    </span>
                    에{" "}
                    <span className="tabular-nums">
                      {simulation.residualAtBedtimeMg.toFixed(1)}mg
                    </span>
                    으로 안전 통과합니다
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#134e4a]">
                    취침 경계선(50mg) 아래로 내려가 수면 방해 부담이 적습니다 (
                    {simulation.sleepDelay.labelKo}).
                  </p>
                </>
              )}

              {/* Cutoff time & heartbeat button */}
              <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-black/10 pt-3 text-sm">
                <span className="font-semibold text-[#1c1917] tabular-nums">
                  {simulation.cutoff.status === "always_safe"
                    ? "마감 시각 제한 없음 (카페인 0mg)"
                    : simulation.cutoff.status === "already_exceeded"
                      ? "기존 섭취만으로 이미 50mg 초과"
                      : `이 음료의 오늘 마지막 마감 시각: ${simulation.cutoff.cutoffTimeLabel}`}
                </span>
                {exceeds && (
                  <button
                    type="button"
                    onClick={handlePulseVibration}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#f5b7b1] bg-white px-3 text-xs font-semibold text-[#991b1b] hover:bg-[#fff5f5]"
                  >
                    <HeartPulseIcon className="h-4 w-4" />
                    밤 {simulation.bedtimeTimeLabel} 심박 진동 체감
                  </button>
                )}
              </div>
            </div>

            {/* 4 Immediate Action Buttons */}
            <div className="grid gap-2 sm:flex sm:flex-wrap">
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#1e293b] px-3.5 text-sm font-semibold text-white hover:bg-[#0f172a] sm:w-auto"
              >
                <CalendarAlarmIcon className="h-4 w-4 shrink-0" />
                마감 알람 (.ics) 받기
              </button>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[#cfc6b8] bg-[#faf8f5] px-3.5 text-sm font-semibold text-[#1c1917] hover:bg-[#f3eee6] sm:w-auto"
              >
                <ShareLinkIcon className="h-4 w-4 shrink-0" />
                오후 커피 경고장 링크 복사
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[#cfc6b8] bg-white px-3.5 text-sm font-semibold text-[#1c1917] hover:bg-[#f3eee6] sm:w-auto"
              >
                <BookmarkSaveIcon className="h-4 w-4 shrink-0" />
                {hasSavedProfile ? "내 설정 다시 저장" : "내 카페인 시계 저장"}
              </button>
            </div>

            {feedbackMsg && (
              <p
                role="status"
                aria-live="polite"
                className="rounded-lg bg-[#f3eee6] px-3.5 py-2 text-xs font-medium text-[#1c1917]"
              >
                {feedbackMsg}
              </p>
            )}
          </div>
        </div>

        {/* 1-Tap Safe Alternative Swap */}
        {safeAlternatives.length > 0 && (
          <div className="mt-6 rounded-xl border border-[#99f6e4] bg-[#ecfdf5]/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#115e59]">
                지금({currentTimeFormatted}) 마셔도 {simulation.bedtimeTimeLabel}에
                50mg 아래로 통과하는 AI 추천 대체 음료
              </p>
              <span className="text-xs font-medium text-[#0f766e]">
                누르면 컵이 즉시 교체됩니다
              </span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {safeAlternatives.map((alt) => (
                <button
                  key={alt.drink.id}
                  type="button"
                  onClick={() => handleSwapSafeDrink(alt.drink)}
                  className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-[#99f6e4] bg-white px-3.5 py-2.5 text-left transition-colors hover:bg-[#ecfdf5]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#1c1917]">
                      {alt.drink.nameKo}
                    </span>
                    <span className="block text-xs text-[#0f766e] tabular-nums">
                      {alt.drink.caffeineMg}mg → 취침 시{" "}
                      {alt.projectedResidualAtBedtimeMg.toFixed(1)}mg
                    </span>
                  </span>
                  <SwapArrowIcon className="h-4 w-4 shrink-0 text-[#0f766e]" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 24h Curve */}
        <div className="mt-6">
          <CaffeineCurveSvg
            curve={simulation.curve}
            bedtimeAbsMinutes={simulation.bedtimeAbsMinutes}
            bedtimeLabel={simulation.bedtimeTimeLabel}
            residualAtBedtimeMg={simulation.residualAtBedtimeMg}
            safeSleepAbsMinutes={simulation.safeSleep.safeSleepAbsMinutes}
            safeSleepLabel={simulation.safeSleep.safeSleepTimeLabel}
            currentTimeMinutes={currentTimeMinutes}
            thresholdMg={SLEEP_THRESHOLD_MG}
          />
        </div>

        {/* Drink Selector Chips by Category */}
        <div className="mt-6 border-t border-[#ece6dc] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold tracking-[-0.02em] text-[#1c1917]">
              AI 추천 음료 1탭 선택 (40종 공식 영양표 검증)
            </h3>
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="음료 분류">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setShowAllChips(false);
                  }}
                  className={`min-h-11 rounded-lg px-3 text-sm font-semibold transition-colors ${
                    activeTab === tab.id
                      ? "bg-[#1c1917] text-white"
                      : "bg-[#f3eee6] text-[#57534e] hover:text-[#1c1917]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 grid gap-2 sm:flex sm:flex-wrap">
            {(showAllChips ? tabDrinks : tabDrinks.slice(0, 6)).map((drink) => {
              const isSelected = drink.id === activeDrink.id;
              return (
                <button
                  key={drink.id}
                  type="button"
                  onClick={() => setSelectedDrinkId(drink.id)}
                  className={`inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors sm:w-auto sm:justify-start ${
                    isSelected
                      ? "border-[#5c331c] bg-[#5c331c] text-white"
                      : "border-[#e4ddd3] bg-[#faf8f5] text-[#1c1917] hover:bg-[#f3eee6]"
                  }`}
                >
                  <span className="font-semibold">{drink.nameKo}</span>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : drink.caffeineMg >= 132
                          ? "bg-[#fef2f2] text-[#b9382c]"
                          : drink.caffeineMg <= 26
                            ? "bg-[#ecfdf5] text-[#0f766e]"
                            : "bg-[#ece6dc] text-[#57534e]"
                    }`}
                  >
                    {drink.caffeineMg}mg
                  </span>
                </button>
              );
            })}
          </div>
          {tabDrinks.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllChips((prev) => !prev)}
              className="mt-2.5 inline-flex min-h-10 items-center rounded-lg border border-[#e4ddd3] bg-[#faf8f5] px-3 text-xs font-semibold text-[#57534e] hover:bg-[#f3eee6] hover:text-[#1c1917]"
            >
              {showAllChips
                ? "대표 6종만 접기"
                : `이 분류 전체 ${tabDrinks.length}종 펼쳐 보기`}
            </button>
          )}
        </div>

        {/* Attribution & official source footer inside workbench */}
        <div className="mt-5 space-y-2">
          <p className="text-xs text-[#57534e]">
            영양 기준: {activeDrink.sourceLabel} ({activeDrink.notesKo})
          </p>
          <GenRankAttribution
            weekStart={latestWeekStart}
            categoryKey={activeDrink.categoryKey}
            entitySlug={activeDrink.genrankEntitySlug}
            entityName={activeDrink.brandKo}
          />
        </div>
      </div>
    </section>
  );
}
