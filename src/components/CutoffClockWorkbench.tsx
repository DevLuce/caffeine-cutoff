"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CaffeineCupSvg } from "@/components/CaffeineCupSvg";
import { CaffeineCurveSvg } from "@/components/CaffeineCurveSvg";
import { GenRankAttribution } from "@/components/GenRankAttribution";
import {
  BookmarkSaveIcon,
  CalendarAlarmIcon,
  CardImageIcon,
  CloseSmallIcon,
  ExternalArrowIcon,
  HeartPulseIcon,
  PlusSmallIcon,
  ShareLinkIcon,
  SwapArrowIcon,
} from "@/components/Icons";
import { LiveAiScorecard } from "@/components/LiveAiScorecard";
import { PasteAiAuditor } from "@/components/PasteAiAuditor";
import { PwaInstallButton } from "@/components/PwaManager";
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
  type DailyLimitProfile,
  type SensitivityLevel,
} from "@/lib/caffeine/pharmacokinetics";
import { renderWarningCardPngBlob } from "@/lib/caffeine/share-card";
import {
  buildShareQueryParams,
  cupsToIntakes,
  decodeCupsParam,
  hasMorningDefaultCup,
  parseCustomCupInput,
  QUICK_ADD_CUP_PRESETS,
  type DailyCupEntry,
} from "@/lib/caffeine/share-state";
import {
  GATE0_WEEK_START,
  VERIFIED_MISLEADING_CASES,
  type MisleadingCaseEvidence,
} from "@/lib/caffeine/verified-findings";
import type { LiveHomeGenRankPayload } from "@/lib/genrank/live-home";
import { genrankQuestionUrl } from "@/lib/genrank/links";

const STORAGE_KEY = "caffeine-cutoff-profile-v2";
const LEGACY_STORAGE_KEY = "caffeine-cutoff-profile-v1";

type FilterTab = "coffee" | "tea" | "energy" | "safe";

interface SavedProfile {
  drinkId: string;
  watchedDrinkId?: string;
  bedtime: string;
  sensitivity: SensitivityLevel;
  dailyLimitProfile?: DailyLimitProfile;
  morningCoffee?: boolean;
  cups?: DailyCupEntry[];
  cupsDateKst?: string;
  lastSeenWeekStart: string;
  savedAt: string;
}

export interface CutoffClockWorkbenchProps {
  latestWeekStart?: string;
  liveGenRankData?: LiveHomeGenRankPayload;
  initialDrinkId?: string;
  initialTime?: string;
  initialBedtime?: string;
  initialSensitivity?: SensitivityLevel;
  initialMorningCoffee?: boolean;
  initialCupsRaw?: string;
  isSharedEntry?: boolean;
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

const DAILY_LIMIT_PROFILES: ReadonlyArray<{
  id: DailyLimitProfile;
  labelKo: string;
  limitText: string;
}> = [
  { id: "adult", labelKo: "성인", limitText: "400mg" },
  { id: "pregnant", labelKo: "임산부", limitText: "300mg" },
  { id: "teen", labelKo: "청소년", limitText: "125mg" },
];

const FEATURED_AI_PICKS: ReadonlyArray<{
  drinkId: string;
  shortName: string;
  badge: string;
  tone: "warn" | "neutral" | "safe";
}> = [
  {
    drinkId: "mega-ice-americano",
    shortName: "메가MGC 아이스",
    badge: "AI 카페 추천",
    tone: "neutral",
  },
  {
    drinkId: "starbucks-americano-tall",
    shortName: "스타벅스 아메리카노",
    badge: "AI 커피 1위",
    tone: "neutral",
  },
  {
    drinkId: "osulloc-moonwalk",
    shortName: "오설록 달빛걷기",
    badge: "Gemini 무카페인 오안내",
    tone: "warn",
  },
  {
    drinkId: "hot6-the-king-zero",
    shortName: "핫식스 더킹 제로",
    badge: "네이버AI 저카페인 오안내",
    tone: "warn",
  },
  {
    drinkId: "bacchus-f",
    shortName: "박카스F",
    badge: "네이버AI 무카페인 오안내",
    tone: "warn",
  },
  {
    drinkId: "ediya-decaf-cold-brew",
    shortName: "이디야 디카페인",
    badge: "안전 대안",
    tone: "safe",
  },
];

function findMisleadingCaseForDrink(
  drinkId: string,
): MisleadingCaseEvidence | undefined {
  if (drinkId === "hot6-the-king-zero" || drinkId === "monster-energy-ultra-kr") {
    return VERIFIED_MISLEADING_CASES.find((c) => c.id === "zero-sugar-100mg");
  }
  if (drinkId === "osulloc-moonwalk") {
    return VERIFIED_MISLEADING_CASES.find((c) => c.id === "moonwalk-fermented-tea");
  }
  if (drinkId === "bacchus-f") {
    return VERIFIED_MISLEADING_CASES.find((c) => c.id === "bacchus-not-caffeine-free");
  }
  if (drinkId === "redbull-original-kr" || drinkId === "redbull-sugarfree-kr") {
    return VERIFIED_MISLEADING_CASES.find((c) => c.id === "us-kr-spec-1-6x");
  }
  return undefined;
}

const FILTER_TABS: ReadonlyArray<{ id: FilterTab; label: string }> = [
  { id: "coffee", label: "커피·카페" },
  { id: "tea", label: "차(티)" },
  { id: "energy", label: "에너지음료" },
  { id: "safe", label: "디카페인·허브티" },
];

function getCurrentKstParts(): { hhmm: string; dateKst: string } {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const yyyy = kst.getUTCFullYear();
  const mo = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(kst.getUTCDate()).padStart(2, "0");
  const hh = String(kst.getUTCHours()).padStart(2, "0");
  const mm = String(kst.getUTCMinutes()).padStart(2, "0");
  return { hhmm: `${hh}:${mm}`, dateKst: `${yyyy}-${mo}-${dd}` };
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
  liveGenRankData,
  initialDrinkId,
  initialTime,
  initialBedtime,
  initialSensitivity,
  initialMorningCoffee,
  initialCupsRaw,
  isSharedEntry = false,
}: CutoffClockWorkbenchProps) {
  const resolvedInitialDrink =
    (initialDrinkId ? getDrinkById(initialDrinkId) : undefined) ??
    getDrinkById("mega-ice-americano") ??
    DRINK_CATALOG[0]!;

  const cupTopRef = useRef<HTMLDivElement | null>(null);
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
  const [dailyLimitProfile, setDailyLimitProfile] =
    useState<DailyLimitProfile>("adult");
  const [repeatDailyAlarm, setRepeatDailyAlarm] = useState<boolean>(true);
  const [dailyCups, setDailyCups] = useState<DailyCupEntry[]>(() =>
    decodeCupsParam(initialCupsRaw, initialMorningCoffee),
  );
  const [showSharedBanner, setShowSharedBanner] = useState<boolean>(isSharedEntry);
  const [showCustomCupForm, setShowCustomCupForm] = useState<boolean>(false);
  const [showCatalogDrawer, setShowCatalogDrawer] = useState<boolean>(false);
  const [showCurve, setShowCurve] = useState<boolean>(true);
  const [customCupTime, setCustomCupTime] = useState<string>("13:00");
  const [customCupMg, setCustomCupMg] = useState<string>("120");
  const [customCupLabel, setCustomCupLabel] = useState<string>("점심 커피");
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [cardBusy, setCardBusy] = useState<boolean>(false);
  const [hasSavedProfile, setHasSavedProfile] = useState<boolean>(false);
  const [watchedDrinkName, setWatchedDrinkName] = useState<string | null>(null);
  const [weekUpdateBanner, setWeekUpdateBanner] = useState<string | null>(null);

  useEffect(() => {
    const { hhmm, dateKst } = getCurrentKstParts();
    if (!initialTime) {
      setTimeStr(hhmm);
    }
    try {
      const raw =
        window.localStorage.getItem(STORAGE_KEY) ??
        window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedProfile>;
      setHasSavedProfile(true);
      const watched = getDrinkById(parsed.watchedDrinkId ?? parsed.drinkId ?? "");
      if (watched) {
        setWatchedDrinkName(watched.nameKo);
      }

      if (!isSharedEntry) {
        if (!initialDrinkId && parsed.drinkId && getDrinkById(parsed.drinkId)) {
          setSelectedDrinkId(parsed.drinkId);
        }
        if (!initialBedtime && parsed.bedtime && /^\d{2}:\d{2}$/.test(parsed.bedtime)) {
          setBedtimeStr(parsed.bedtime);
        }
        if (
          !initialSensitivity &&
          (parsed.sensitivity === "fast" ||
            parsed.sensitivity === "standard" ||
            parsed.sensitivity === "sensitive")
        ) {
          setSensitivity(parsed.sensitivity);
        }
        if (
          parsed.dailyLimitProfile === "adult" ||
          parsed.dailyLimitProfile === "pregnant" ||
          parsed.dailyLimitProfile === "teen"
        ) {
          setDailyLimitProfile(parsed.dailyLimitProfile);
        }
        if (initialCupsRaw === undefined && initialMorningCoffee === undefined) {
          // Reset daily cups automatically on a new KST day
          if (Array.isArray(parsed.cups) && (!parsed.cupsDateKst || parsed.cupsDateKst === dateKst)) {
            setDailyCups(parsed.cups.slice(0, 8));
          } else if (parsed.cupsDateKst && parsed.cupsDateKst !== dateKst) {
            setDailyCups([]);
          } else if (parsed.morningCoffee) {
            setDailyCups(decodeCupsParam(undefined, true));
          }
        }
      }
      if (parsed.lastSeenWeekStart && parsed.lastSeenWeekStart !== latestWeekStart) {
        setWeekUpdateBanner(
          `저장한 즐겨찾기(${watched?.nameKo ?? "내 음료"}) 기준 ${parsed.lastSeenWeekStart} 주 이후 새 측정 주(${latestWeekStart} 주)가 발행되었습니다.`,
        );
      }
    } catch {
      // Ignore corrupt localStorage safely
    }
  }, [
    initialBedtime,
    initialCupsRaw,
    initialDrinkId,
    initialMorningCoffee,
    initialSensitivity,
    initialTime,
    isSharedEntry,
    latestWeekStart,
  ]);

  const activeDrink = getDrinkById(selectedDrinkId) ?? resolvedInitialDrink;
  const activeMisleadingCase = useMemo(
    () => findMisleadingCaseForDrink(activeDrink.id),
    [activeDrink.id],
  );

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

  const existingIntakes = useMemo(() => cupsToIntakes(dailyCups), [dailyCups]);
  const morningChecked = useMemo(() => hasMorningDefaultCup(dailyCups), [dailyCups]);
  const existingTotalMg = useMemo(
    () => dailyCups.reduce((sum, cup) => sum + cup.caffeineMg, 0),
    [dailyCups],
  );

  const simulation = useMemo(
    () =>
      simulateCaffeineSnapshot({
        currentTimeMinutes,
        bedtimeMinutes,
        existingIntakes,
        plannedDrinkMg: activeDrink.caffeineMg,
        sensitivity,
        dailyLimitProfile,
      }),
    [
      activeDrink.caffeineMg,
      bedtimeMinutes,
      currentTimeMinutes,
      dailyLimitProfile,
      existingIntakes,
      sensitivity,
    ],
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

  function handleSelectDrinkAndScroll(drinkId: string) {
    const drink = getDrinkById(drinkId);
    if (!drink) return;
    setSelectedDrinkId(drink.id);
    showToast(`${drink.nameKo} (${drink.caffeineMg}mg)을 컵에 담아 재계산했습니다.`);
    cupTopRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function handleToggleMorningCoffee(checked: boolean) {
    if (checked) {
      if (!hasMorningDefaultCup(dailyCups)) {
        setDailyCups((prev) => [
          {
            id: `cup-morning-${Date.now()}`,
            timeMinutes: 9 * 60,
            caffeineMg: 150,
            label: "아메리카노",
          },
          ...prev.slice(0, 7),
        ]);
      }
    } else {
      setDailyCups((prev) =>
        prev.filter((c) => !(c.timeMinutes === 9 * 60 && c.caffeineMg === 150)),
      );
    }
  }

  function handleQuickAddCup(preset: (typeof QUICK_ADD_CUP_PRESETS)[number]) {
    if (dailyCups.length >= 8) {
      showToast("하루 누적 잔은 최대 8잔까지 추가할 수 있습니다.");
      return;
    }
    setDailyCups((prev) => [
      ...prev,
      {
        id: `cup-${preset.presetId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timeMinutes: preset.timeMinutes,
        caffeineMg: preset.caffeineMg,
        label: preset.label,
      },
    ]);
    showToast(`${preset.timeStr} ${preset.label}(${preset.caffeineMg}mg)을 누적에 추가했습니다.`);
  }

  function handleRemoveCup(cupId: string) {
    setDailyCups((prev) => prev.filter((c) => c.id !== cupId));
  }

  function handleAddCustomCup() {
    const parsed = parseCustomCupInput(
      customCupTime,
      Number.parseInt(customCupMg, 10),
      customCupLabel,
    );
    if (!parsed) {
      showToast("시각과 카페인 함량(1~600mg)을 올바르게 입력해 주세요.");
      return;
    }
    if (dailyCups.length >= 8) {
      showToast("하루 누적 잔은 최대 8잔까지 추가할 수 있습니다.");
      return;
    }
    setDailyCups((prev) => [...prev, parsed]);
    setShowCustomCupForm(false);
    showToast(`${customCupTime} ${parsed.label}(${parsed.caffeineMg}mg)을 누적에 추가했습니다.`);
  }

  function handleResetToMySettings() {
    setShowSharedBanner(false);
    const { hhmm } = getCurrentKstParts();
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/");
      try {
        const raw =
          window.localStorage.getItem(STORAGE_KEY) ??
          window.localStorage.getItem(LEGACY_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<SavedProfile>;
          if (parsed.drinkId && getDrinkById(parsed.drinkId)) {
            setSelectedDrinkId(parsed.drinkId);
          }
          if (parsed.bedtime) setBedtimeStr(parsed.bedtime);
          if (parsed.sensitivity) setSensitivity(parsed.sensitivity);
          if (parsed.dailyLimitProfile) setDailyLimitProfile(parsed.dailyLimitProfile);
          if (Array.isArray(parsed.cups)) {
            setDailyCups(parsed.cups);
          } else {
            setDailyCups(decodeCupsParam(undefined, parsed.morningCoffee));
          }
          setTimeStr(hhmm);
          showToast("저장해 둔 내 카페인 설정으로 초기화했습니다.");
          return;
        }
      } catch {
        // Fallback cleanly
      }
    }
    setSelectedDrinkId("mega-ice-americano");
    setBedtimeStr("23:00");
    setSensitivity("standard");
    setDailyLimitProfile("adult");
    setDailyCups([]);
    setTimeStr(hhmm);
    showToast("기본 설정(취침 23:00 · 표준 5h · 누적 0잔)으로 초기화했습니다.");
  }

  async function handleShareOrDownloadCard() {
    setCardBusy(true);
    try {
      const topAlt = safeAlternatives[0];
      const blob = await renderWarningCardPngBlob({
        drinkNameKo: activeDrink.nameKo,
        servingLabelKo: activeDrink.servingLabelKo,
        drinkCaffeineMg: activeDrink.caffeineMg,
        drinkType: activeDrink.drinkType,
        drinkTimeLabel: formatMinutesToTime(currentTimeMinutes).timeLabel,
        bedtimeLabel: simulation.bedtimeTimeLabel,
        sensitivityLabelKo: SENSITIVITY_PRESETS[sensitivity].labelKo,
        existingCupsCount: dailyCups.length,
        existingTotalMg,
        residualAtBedtimeMg: simulation.residualAtBedtimeMg,
        thresholdMg: SLEEP_THRESHOLD_MG,
        exceedsThreshold: simulation.exceedsBedtimeThreshold,
        safeSleepLabel: simulation.safeSleep.safeSleepTimeLabel,
        safeSleepNextDay: simulation.safeSleep.dayOffset > 0,
        cutoffTimeLabel: simulation.cutoff.cutoffTimeLabel,
        cutoffAbsMinutes: simulation.cutoff.cutoffAbsMinutes,
        safeAlternative: topAlt
          ? {
              nameKo: topAlt.drink.nameKo,
              caffeineMg: topAlt.drink.caffeineMg,
              projectedResidualMg: topAlt.projectedResidualAtBedtimeMg,
            }
          : null,
        weekStart: latestWeekStart,
      });

      const fileName = `caffeine-warning-${activeDrink.id}.png`;
      const shareParams = buildShareQueryParams({
        drinkId: activeDrink.id,
        timeStr,
        bedtimeStr,
        sensitivity,
        cups: dailyCups,
      });
      const shareUrl = `${window.location.origin}/?${shareParams.toString()}`;

      const file = new File([blob], fileName, { type: "image/png" });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      const isMobileDevice =
        /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (typeof window.matchMedia === "function" &&
          window.matchMedia("(pointer: coarse)").matches);

      if (
        isMobileDevice &&
        typeof nav.share === "function" &&
        typeof nav.canShare === "function" &&
        nav.canShare({ files: [file] })
      ) {
        await nav.share({
          files: [file],
          title: `몇 시에 잠들까? — ${activeDrink.nameKo}`,
          text: `${timeStr}에 ${activeDrink.nameKo}(${activeDrink.caffeineMg}mg) 마시면 ${simulation.bedtimeTimeLabel} 잔류 ${simulation.residualAtBedtimeMg.toFixed(1)}mg`,
          url: shareUrl,
        });
        showToast("카페인 경고장 이미지를 공유했습니다.");
        return;
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("카페인 경고장 PNG(1080×1350)를 저장했습니다.");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      showToast("경고장 이미지를 만드는 중 오류가 발생했습니다. 링크 복사를 이용해 주세요.");
    } finally {
      setCardBusy(false);
    }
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
      repeatDaily: repeatDailyAlarm,
      siteUrl:
        typeof window !== "undefined"
          ? `${window.location.origin}/drink/${activeDrink.id}`
          : undefined,
    });

    const blob = new Blob([icsText], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = repeatDailyAlarm
      ? `caffeine-cutoff-daily-${activeDrink.id}.ics`
      : `caffeine-cutoff-${activeDrink.id}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(
      repeatDailyAlarm
        ? "매일 반복 마감 15분 전 알람(.ics · RRULE:DAILY)을 내려받았습니다."
        : "오늘 1회 마감 15분 전 알람(.ics)을 내려받았습니다.",
    );
  }

  async function handleCopyShareLink() {
    const params = buildShareQueryParams({
      drinkId: activeDrink.id,
      timeStr,
      bedtimeStr,
      sensitivity,
      cups: dailyCups,
    });
    const shareUrl = `${window.location.origin}/?${params.toString()}`;
    window.history.replaceState(null, "", `/?${params.toString()}`);

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("공유 링크를 복사했습니다. 친구가 열면 지금 계산 상태가 그대로 복원됩니다.");
    } catch {
      showToast(`공유 주소가 주소창에 반영되었습니다: ${shareUrl}`);
    }
  }

  function handleSaveProfile() {
    const { dateKst } = getCurrentKstParts();
    const payload: SavedProfile = {
      drinkId: activeDrink.id,
      watchedDrinkId: activeDrink.id,
      bedtime: bedtimeStr,
      sensitivity,
      dailyLimitProfile,
      morningCoffee: morningChecked,
      cups: dailyCups,
      cupsDateKst: dateKst,
      lastSeenWeekStart: latestWeekStart,
      savedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setHasSavedProfile(true);
      setWatchedDrinkName(activeDrink.nameKo);
      setWeekUpdateBanner(null);
      showToast(
        `내 시계 저장 완료: 취침 ${bedtimeStr}, 즐겨찾기 ${activeDrink.nameKo} 주간 감시 (${latestWeekStart} 주 기준, 누적 잔은 자정 자동 초기화).`,
      );
    } catch {
      showToast("브라우저 저장소가 비활성화되어 저장하지 못했습니다.");
    }
  }

  function handlePulseVibration() {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate([45, 70, 45, 160, 45, 70, 45]);
      showToast(
        `${simulation.bedtimeTimeLabel} 체내 ${simulation.residualAtBedtimeMg.toFixed(1)}mg 각성 박동 진동을 재생했습니다.`,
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
  const safeSleepText = exceeds
    ? `${simulation.safeSleep.dayOffset > 0 ? "새벽 " : ""}${simulation.safeSleep.safeSleepTimeLabel}`
    : `${simulation.bedtimeTimeLabel} 가능`;
  const cutoffBadgeText =
    simulation.cutoff.status === "always_safe"
      ? "제한 없음"
      : simulation.cutoff.status === "already_exceeded"
        ? "초과됨"
        : simulation.cutoff.cutoffTimeLabel ?? "—";

  return (
    <div className="space-y-6">
      {showSharedBanner && (
        <div
          role="region"
          aria-label="공유받은 결과 안내"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d8c3ae] bg-[#f3eee6] px-4 py-2.5 text-xs sm:text-sm"
        >
          <p className="font-medium text-[#1c1917]">
            공유받은 카페인 계산 결과입니다 — 내 취침 시각으로 바꿔서 바로 확인해
            보세요.
          </p>
          <button
            type="button"
            onClick={handleResetToMySettings}
            className="inline-flex min-h-10 shrink-0 items-center rounded-lg border border-[#cfc6b8] bg-white px-3 text-xs font-semibold text-[#1c1917] hover:bg-[#faf8f5]"
          >
            내 설정으로 초기화
          </button>
        </div>
      )}

      {weekUpdateBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#c7d2fe] bg-[#eef2ff] px-4 py-2.5 text-xs text-[#1e1b4b] sm:text-sm">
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

      {/* 1. PRIMARY CUTOFF CLOCK — Quiet, immediate above-the-fold calculation */}
      <section
        ref={cupTopRef}
        aria-label="카페인 마감 시계 계산기"
        className="cc-surface p-3.5 sm:p-6"
      >
        {/* Top 1-Tap GenRank AI Pick & Misleading Chips */}
        <div
          aria-label="GenRank AI 추천 및 오안내 대표 음료 빠른 선택"
          className="cc-pick-grid mb-3.5 sm:mb-4"
        >
          {FEATURED_AI_PICKS.map((pick) => {
            const drink = getDrinkById(pick.drinkId);
            if (!drink) return null;
            const isSelected = drink.id === activeDrink.id;
            return (
              <button
                key={pick.drinkId}
                type="button"
                onClick={() => setSelectedDrinkId(drink.id)}
                className={`flex min-h-12 flex-col items-start justify-center rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                  isSelected
                    ? "border-[#1c1917] bg-[#1c1917] text-white"
                    : "border-[#e4ddd3] bg-[#faf8f5] text-[#1c1917] hover:bg-[#f3eee6]"
                }`}
              >
                <span
                  className={`text-[10px] font-bold leading-tight ${
                    isSelected
                      ? "text-[#fde68a]"
                      : pick.tone === "warn"
                        ? "text-[#b9382c]"
                        : pick.tone === "safe"
                          ? "text-[#0f766e]"
                          : "text-[#312e81]"
                  }`}
                >
                  {pick.badge}
                </span>
                <span className="mt-0.5 flex w-full items-baseline justify-between gap-1 text-xs font-bold leading-tight">
                  <span className="truncate">{pick.shortName}</span>
                  <span
                    className={`shrink-0 text-[10.5px] font-semibold tabular-nums ${
                      isSelected ? "text-white/80" : "text-[#57534e]"
                    }`}
                  >
                    {drink.caffeineMg}mg
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Verdict Hero Unit: Transparent Cup + Scannable 3 KPIs + Direct Actions */}
        <div
          className={`rounded-2xl border p-3.5 sm:p-5 ${
            exceeds
              ? "border-[#f5b7b1] bg-[#fef2f2]/85"
              : "border-[#99f6e4] bg-[#ecfdf5]/85"
          }`}
        >
          <div className="cc-verdict-grid">
            {/* Cup column */}
            <div className="grid grid-cols-[118px_1fr] items-center gap-3 sm:flex sm:flex-col sm:items-center sm:rounded-xl sm:border sm:border-black/5 sm:bg-white/85 sm:px-3 sm:py-3.5">
              <div className="mx-auto w-full max-w-[118px] sm:max-w-[180px]">
                <CaffeineCupSvg
                  residualAtBedtimeMg={simulation.residualAtBedtimeMg}
                  thresholdMg={SLEEP_THRESHOLD_MG}
                  bedtimeLabel={simulation.bedtimeTimeLabel}
                  drinkType={activeDrink.drinkType}
                  drinkNameKo={activeDrink.nameKo}
                />
              </div>

              <div className="space-y-1.5 sm:hidden">
                <p className="text-xs font-semibold text-[#57534e] tabular-nums">
                  {currentTimeFormatted} 섭취 · {activeDrink.caffeineMg}mg
                </p>
                <p
                  className={`text-3xl font-extrabold leading-none tracking-[-0.03em] tabular-nums ${
                    exceeds ? "text-[#b9382c]" : "text-[#0f766e]"
                  }`}
                >
                  {simulation.residualAtBedtimeMg.toFixed(1)}mg
                </p>
                <p className="text-xs font-bold text-[#1c1917] tabular-nums">
                  {simulation.bedtimeTimeLabel} 잔류{" "}
                  {exceeds
                    ? `(+${simulation.excessAboveThresholdMg.toFixed(1)}mg 초과)`
                    : "(50mg 통과)"}
                </p>
                <p
                  className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                    exceeds
                      ? "bg-white text-[#991b1b]"
                      : "bg-white text-[#115e59]"
                  }`}
                >
                  취침 <span className="whitespace-nowrap">{safeSleepText}</span>
                </p>
              </div>

              <Link
                href={`/drink/${activeDrink.id}`}
                className="col-span-2 hidden min-h-8 items-center text-center text-xs font-semibold text-[#5c331c] underline decoration-[#d8c3ae] hover:decoration-[#5c331c] sm:mt-1 sm:inline-flex"
              >
                이 음료 상세·마감표 보기
              </Link>
            </div>

            {/* Verdict & Actions column */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-[#57534e] sm:text-sm">
                  <strong className="text-[#1c1917]">{activeDrink.nameKo}</strong> ·{" "}
                  {activeDrink.servingLabelKo} ·{" "}
                  <span className="tabular-nums">{activeDrink.caffeineMg}mg</span>
                  {dailyCups.length > 0 && (
                    <span className="ml-1 font-semibold text-[#5c331c] tabular-nums">
                      + 누적 {dailyCups.length}잔({existingTotalMg}mg)
                    </span>
                  )}
                </p>
                <Link
                  href={`/drink/${activeDrink.id}`}
                  className="text-xs font-semibold text-[#5c331c] underline sm:hidden"
                >
                  상세표
                </Link>
              </div>

              <h2
                className={`sr-only text-lg font-extrabold leading-snug tracking-[-0.025em] sm:not-sr-only sm:text-2xl ${
                  exceeds ? "text-[#991b1b]" : "text-[#115e59]"
                }`}
              >
                {exceeds ? (
                  <>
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
                  </>
                ) : (
                  <>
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
                  </>
                )}
              </h2>

              <dl className="grid grid-cols-3 gap-1.5 sm:gap-2">
                <div className="rounded-xl border border-black/8 bg-white/90 px-1.5 py-2 min-[360px]:px-2.5 sm:px-3.5 sm:py-2.5">
                  <dt className="whitespace-nowrap text-[10.5px] font-semibold text-[#57534e] tabular-nums min-[360px]:text-[11px]">
                    {simulation.bedtimeTimeLabel} 잔류
                  </dt>
                  <dd
                    className={`mt-0.5 whitespace-nowrap text-[12.5px] font-extrabold tabular-nums min-[360px]:text-sm sm:text-xl ${
                      exceeds ? "text-[#b9382c]" : "text-[#0f766e]"
                    }`}
                  >
                    {simulation.residualAtBedtimeMg.toFixed(1)}mg
                  </dd>
                </div>
                <div className="rounded-xl border border-black/8 bg-white/90 px-1.5 py-2 min-[360px]:px-2.5 sm:px-3.5 sm:py-2.5">
                  <dt className="whitespace-nowrap text-[10.5px] font-semibold text-[#57534e] min-[360px]:text-[11px]">
                    50mg 취침
                  </dt>
                  <dd className="mt-0.5 whitespace-nowrap text-[12.5px] font-extrabold text-[#1c1917] tabular-nums min-[360px]:text-sm sm:text-xl">
                    {safeSleepText}
                  </dd>
                </div>
                <div className="rounded-xl border border-black/8 bg-white/90 px-1.5 py-2 min-[360px]:px-2.5 sm:px-3.5 sm:py-2.5">
                  <dt className="whitespace-nowrap text-[10.5px] font-semibold text-[#57534e] min-[360px]:text-[11px]">
                    오늘 마감
                  </dt>
                  <dd className="mt-0.5 whitespace-nowrap text-[12.5px] font-extrabold text-[#312e81] tabular-nums min-[360px]:text-sm sm:text-xl">
                    {cutoffBadgeText}
                  </dd>
                </div>
              </dl>

              <p
                className={`text-xs leading-relaxed sm:text-sm ${
                  exceeds ? "text-[#7f1d1d]" : "text-[#134e4a]"
                }`}
              >
                {exceeds
                  ? `수면 경계선(50mg)을 +${simulation.excessAboveThresholdMg.toFixed(1)}mg 초과해 입면 지연 ${simulation.sleepDelay.minMinutes}~${simulation.sleepDelay.maxMinutes}분이 예상됩니다 (${simulation.sleepDelay.labelKo}).`
                  : `수면 경계선(50mg) 아래로 내려가 취침 부담이 적습니다 (${simulation.sleepDelay.labelKo}).`}
              </p>

              {/* Inline AI Misleading Claim Rebuttal when applicable */}
              {activeMisleadingCase && (
                <div
                  role="note"
                  aria-label="AI 오안내 검증 근거"
                  className="rounded-xl border border-[#fecaca] bg-white px-3 py-2.5 text-xs leading-relaxed text-[#1c1917]"
                >
                  <p className="font-bold text-[#991b1b]">
                    AI 오안내 검증 ({activeMisleadingCase.modelName}):{" "}
                    {activeMisleadingCase.titleKo}
                  </p>
                  <p className="mt-1 text-[#57534e]">
                    {activeMisleadingCase.officialFactKo}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Link
                      href={`/question/${activeMisleadingCase.questionSlug}`}
                      prefetch={false}
                      className="font-semibold text-[#1c1917] underline"
                    >
                      6개 AI 원문 감사
                    </Link>
                    <a
                      href={genrankQuestionUrl(activeMisleadingCase.questionSlug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-[#312e81] underline"
                    >
                      GenRank 질문 원문 ({latestWeekStart} 주)
                      <ExternalArrowIcon className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}

              {/* Focused Action Row */}
              <div className="grid grid-cols-2 gap-2 pt-1 sm:flex sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  disabled={cardBusy}
                  onClick={handleShareOrDownloadCard}
                  className="col-span-2 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#1e293b] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0f172a] disabled:opacity-60 sm:col-span-1 sm:w-auto"
                >
                  <CardImageIcon className="h-4 w-4 shrink-0" />
                  {cardBusy ? "경고장 만드는 중..." : "경고장 이미지 저장 / 공유"}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadIcs}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#cfc6b8] bg-white px-3 text-xs font-semibold text-[#1c1917] hover:bg-[#f3eee6] sm:text-sm"
                >
                  <CalendarAlarmIcon className="h-4 w-4 shrink-0" />
                  {repeatDailyAlarm ? "매일 마감 알람 (.ics)" : "오늘 마감 알람 (.ics)"}
                </button>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#cfc6b8] bg-white px-3 text-xs font-semibold text-[#1c1917] hover:bg-[#f3eee6] sm:text-sm"
                >
                  <ShareLinkIcon className="h-4 w-4 shrink-0" />
                  링크 복사
                </button>
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#cfc6b8] bg-white px-3 text-xs font-semibold text-[#1c1917] hover:bg-[#f3eee6] sm:text-sm"
                >
                  <BookmarkSaveIcon className="h-4 w-4 shrink-0" />
                  {hasSavedProfile ? "즐겨찾기·설정 갱신" : "내 시계·주간 감시 저장"}
                </button>
                {exceeds && (
                  <button
                    type="button"
                    onClick={handlePulseVibration}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#f5b7b1] bg-white px-3 text-xs font-semibold text-[#991b1b] hover:bg-[#fff5f5] sm:text-sm"
                  >
                    <HeartPulseIcon className="h-4 w-4 shrink-0" />
                    심박 진동
                  </button>
                )}
                <PwaInstallButton />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534e]">
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={repeatDailyAlarm}
                    onChange={(e) => setRepeatDailyAlarm(e.target.checked)}
                    className="h-4 w-4 accent-[#312e81]"
                  />
                  <span>캘린더 마감 알람 매일 반복 (RRULE:DAILY)</span>
                </label>
                {watchedDrinkName && (
                  <span>
                    주간 감시 중: <strong className="text-[#1c1917]">{watchedDrinkName}</strong>
                  </span>
                )}
              </div>

              {feedbackMsg && (
                <p
                  role="status"
                  aria-live="polite"
                  className="rounded-lg bg-white/95 px-3 py-2 text-xs font-medium text-[#1c1917]"
                >
                  {feedbackMsg}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 1-Tap Safe Alternative Swap */}
        {safeAlternatives.length > 0 && (
          <div className="mt-4 rounded-xl border border-[#99f6e4] bg-[#ecfdf5]/55 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#115e59]">
                지금({currentTimeFormatted}) 마셔도 {simulation.bedtimeTimeLabel}에
                50mg 이하로 통과하는 대체 음료
              </p>
              <span className="text-xs font-medium text-[#0f766e]">
                1탭 즉시 교체
              </span>
            </div>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
              {safeAlternatives.map((alt) => (
                <button
                  key={alt.drink.id}
                  type="button"
                  onClick={() => handleSwapSafeDrink(alt.drink)}
                  className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-[#99f6e4] bg-white px-3 py-2 text-left transition-colors hover:bg-[#ecfdf5]"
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

        {/* Controls: Time + Bedtime + Sensitivity + MFDS Target Group */}
        <div className="cc-controls-grid mt-5 border-t border-[#ece6dc] pt-5">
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
                onClick={() => setTimeStr(getCurrentKstParts().hhmm)}
                className="min-h-10 rounded-md px-2 text-xs font-semibold text-[#5c331c] underline decoration-[#d8c3ae] hover:bg-[#f3eee6]"
              >
                지금 시각
              </button>
            </div>
            <div className="mt-2 space-y-1.5">
              <div className="grid grid-cols-4 gap-1">
                {TIME_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setTimeStr(preset.value)}
                    className={`min-h-11 rounded-lg border px-1 text-xs font-semibold tabular-nums transition-colors ${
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

          <div>
            <span className="block text-xs font-semibold text-[#57534e]">
              목표 취침 시각
            </span>
            <div className="mt-2 grid grid-cols-4 gap-1">
              {BEDTIME_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setBedtimeStr(preset.value)}
                  className={`min-h-11 rounded-lg border px-1 text-xs font-semibold tabular-nums transition-colors ${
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

          <div>
            <span className="block text-xs font-semibold text-[#57534e]">
              카페인 민감도 (반감기)
            </span>
            <div className="mt-2 grid grid-cols-3 gap-1">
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
                    className={`min-h-11 rounded-lg border px-1.5 text-xs font-semibold tabular-nums transition-colors ${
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

          <div>
            <span className="block text-xs font-semibold text-[#57534e]">
              식약처 일일 기준
            </span>
            <div className="mt-2 grid grid-cols-3 gap-1">
              {DAILY_LIMIT_PROFILES.map((prof) => (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => setDailyLimitProfile(prof.id)}
                  className={`min-h-11 rounded-lg border px-1 text-xs font-semibold tabular-nums transition-colors ${
                    dailyLimitProfile === prof.id
                      ? "border-[#1e293b] bg-[#1e293b] text-white"
                      : "border-[#e4ddd3] bg-[#faf8f5] text-[#1c1917] hover:bg-[#f3eee6]"
                  }`}
                >
                  <span className="block leading-tight">{prof.labelKo}</span>
                  <span className="block text-[10px] opacity-80">
                    {prof.limitText}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Multi-Cup Daily Cumulative Stack */}
        <div className="mt-4 rounded-xl border border-[#e4ddd3] bg-[#faf8f5] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-semibold text-[#1c1917]">
              <input
                type="checkbox"
                checked={morningChecked}
                onChange={(e) => handleToggleMorningCoffee(e.target.checked)}
                className="h-5 w-5 accent-[#5c331c]"
              />
              <span>오전 9시 아메리카노 1잔(150mg) 이미 마심</span>
            </label>
            <span
              className={`text-xs font-semibold tabular-nums ${
                simulation.dailyLimit.exceeded ? "text-[#b9382c]" : "text-[#57534e]"
              }`}
            >
              식약처 1일 권고량({simulation.dailyLimit.limitMg}mg)의{" "}
              {simulation.dailyLimit.percent}%
              {simulation.dailyLimit.exceeded ? " · 한도 초과" : ""}
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-[#57534e]">
              오늘 이미 마신 잔 추가:
            </span>
            {QUICK_ADD_CUP_PRESETS.map((preset) => (
              <button
                key={preset.presetId}
                type="button"
                onClick={() => handleQuickAddCup(preset)}
                className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[#cfc6b8] bg-white px-2.5 text-xs font-semibold text-[#1c1917] tabular-nums hover:bg-[#f3eee6]"
              >
                <PlusSmallIcon className="h-3.5 w-3.5 text-[#5c331c]" />
                {preset.timeStr} {preset.label} {preset.caffeineMg}mg
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowCustomCupForm((prev) => !prev)}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-dashed border-[#b07443] bg-white px-2.5 text-xs font-semibold text-[#5c331c] hover:bg-[#f3eee6]"
            >
              <PlusSmallIcon className="h-3.5 w-3.5" />
              직접 입력
            </button>
          </div>

          {showCustomCupForm && (
            <div className="mt-3 grid gap-2 rounded-lg border border-[#e4ddd3] bg-white p-3 sm:grid-cols-[120px_110px_1fr_auto]">
              <input
                type="time"
                value={customCupTime}
                onChange={(e) => setCustomCupTime(e.target.value)}
                aria-label="이전 섭취 시각"
                className="min-h-11 rounded-lg border border-[#cfc6b8] px-2.5 text-sm tabular-nums"
              />
              <input
                type="number"
                min={1}
                max={600}
                value={customCupMg}
                onChange={(e) => setCustomCupMg(e.target.value)}
                aria-label="이전 섭취 카페인 mg"
                placeholder="mg"
                className="min-h-11 rounded-lg border border-[#cfc6b8] px-2.5 text-sm tabular-nums"
              />
              <input
                type="text"
                maxLength={24}
                value={customCupLabel}
                onChange={(e) => setCustomCupLabel(e.target.value)}
                aria-label="이전 섭취 음료명"
                placeholder="음료 이름"
                className="min-h-11 rounded-lg border border-[#cfc6b8] px-2.5 text-sm"
              />
              <button
                type="button"
                onClick={handleAddCustomCup}
                className="min-h-11 rounded-lg bg-[#5c331c] px-4 text-sm font-semibold text-white hover:bg-[#472614]"
              >
                추가
              </button>
            </div>
          )}

          {dailyCups.length > 0 && (
            <div
              aria-label="오늘 이미 마신 잔 목록"
              className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#e4ddd3] pt-2.5"
            >
              {dailyCups.map((cup) => (
                <span
                  key={cup.id}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#d8c3ae] bg-white pl-2.5 pr-1 text-xs font-semibold text-[#1c1917] tabular-nums"
                >
                  <span>
                    {formatMinutesToTime(cup.timeMinutes).timeLabel} {cup.label}{" "}
                    {cup.caffeineMg}mg
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveCup(cup.id)}
                    aria-label={`${formatMinutesToTime(cup.timeMinutes).timeLabel} ${cup.label} 삭제`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#57534e] hover:bg-[#fef2f2] hover:text-[#b9382c]"
                  >
                    <CloseSmallIcon className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
              <span className="ml-auto text-xs text-[#57534e] tabular-nums">
                기존 {dailyCups.length}잔 취침 잔류: +
                {simulation.residualAtBedtimeWithoutPlannedMg.toFixed(1)}mg
              </span>
            </div>
          )}
        </div>

        {/* Collapsible 40-Drink Catalog + 24h Curve Toggles (keeps first screen clean & calm) */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ece6dc] pt-4">
          <button
            type="button"
            onClick={() => setShowCatalogDrawer((prev) => !prev)}
            className="inline-flex min-h-11 items-center rounded-xl border border-[#cfc6b8] bg-[#faf8f5] px-3.5 text-xs font-semibold text-[#1c1917] hover:bg-[#f3eee6] sm:text-sm"
          >
            {showCatalogDrawer
              ? "전체 40종 음료 목록 접기"
              : "다른 AI 추천 음료 40종에서 고르기"}
          </button>
          <button
            type="button"
            onClick={() => setShowCurve((prev) => !prev)}
            className="inline-flex min-h-10 items-center rounded-lg px-2.5 text-xs font-semibold text-[#57534e] underline hover:text-[#1c1917]"
          >
            {showCurve ? "24시간 반감기 곡선 접기" : "24시간 반감기 곡선 보기"}
          </button>
        </div>

        {showCatalogDrawer && (
          <div className="mt-4 rounded-xl border border-[#e4ddd3] bg-[#faf8f5] p-3.5">
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="음료 분류">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-11 rounded-lg px-3 text-sm font-semibold transition-colors ${
                    activeTab === tab.id
                      ? "bg-[#1c1917] text-white"
                      : "bg-white text-[#57534e] hover:text-[#1c1917]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="mt-3 grid gap-2 sm:flex sm:flex-wrap">
              {tabDrinks.map((drink) => {
                const isSelected = drink.id === activeDrink.id;
                return (
                  <button
                    key={drink.id}
                    type="button"
                    onClick={() => setSelectedDrinkId(drink.id)}
                    className={`inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors sm:w-auto sm:justify-start ${
                      isSelected
                        ? "border-[#5c331c] bg-[#5c331c] text-white"
                        : "border-[#e4ddd3] bg-white text-[#1c1917] hover:bg-[#f3eee6]"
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
          </div>
        )}

        {showCurve && (
          <div className="mt-4">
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
        )}

        <div className="mt-4 space-y-2">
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
      </section>

      {/* 2. LIVE GENRANK-DRIVEN 6-AI REAL-TIME SLEEP SCORECARD */}
      {liveGenRankData && (
        <LiveAiScorecard
          liveData={liveGenRankData}
          currentTimeMinutes={currentTimeMinutes}
          bedtimeMinutes={bedtimeMinutes}
          bedtimeLabel={simulation.bedtimeTimeLabel}
          sensitivity={sensitivity}
          dailyLimitProfile={dailyLimitProfile}
          existingIntakes={existingIntakes}
          activeDrinkId={activeDrink.id}
          onSelectDrink={handleSelectDrinkAndScroll}
        />
      )}

      {/* 3. PASTE-TO-AUDIT CLIENT DETERMINISTIC AI ANSWER VERIFIER */}
      <PasteAiAuditor
        currentTimeMinutes={currentTimeMinutes}
        bedtimeMinutes={bedtimeMinutes}
        bedtimeLabel={simulation.bedtimeTimeLabel}
        sensitivity={sensitivity}
        dailyLimitProfile={dailyLimitProfile}
        existingIntakes={existingIntakes}
        weekStart={latestWeekStart}
        onSelectDrink={handleSelectDrinkAndScroll}
      />
    </div>
  );
}
