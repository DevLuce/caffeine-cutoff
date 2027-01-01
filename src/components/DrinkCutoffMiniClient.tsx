"use client";

import { useMemo, useState } from "react";
import { CaffeineCupSvg } from "@/components/CaffeineCupSvg";
import { CaffeineCurveSvg } from "@/components/CaffeineCurveSvg";
import { CalendarAlarmIcon } from "@/components/Icons";
import type { DrinkCatalogItem } from "@/lib/caffeine/catalog";
import { generateCutoffAlarmIcs } from "@/lib/caffeine/ics";
import {
  parseTimeToMinutes,
  SENSITIVITY_PRESETS,
  simulateCaffeineSnapshot,
  SLEEP_THRESHOLD_MG,
  type SensitivityLevel,
} from "@/lib/caffeine/pharmacokinetics";

export function DrinkCutoffMiniClient({ drink }: { drink: DrinkCatalogItem }) {
  const [timeStr, setTimeStr] = useState("16:00");
  const [bedtimeStr, setBedtimeStr] = useState("23:00");
  const [sensitivity, setSensitivity] = useState<SensitivityLevel>("standard");
  const [morningCoffee, setMorningCoffee] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const currentMin = useMemo(() => {
    try {
      return parseTimeToMinutes(timeStr);
    } catch {
      return 16 * 60;
    }
  }, [timeStr]);

  const bedtimeMin = useMemo(() => {
    try {
      return parseTimeToMinutes(bedtimeStr);
    } catch {
      return 23 * 60;
    }
  }, [bedtimeStr]);

  const sim = useMemo(
    () =>
      simulateCaffeineSnapshot({
        currentTimeMinutes: currentMin,
        bedtimeMinutes: bedtimeMin,
        existingIntakes: morningCoffee
          ? [{ timeMinutes: 9 * 60, caffeineMg: 150 }]
          : [],
        plannedDrinkMg: drink.caffeineMg,
        sensitivity,
      }),
    [bedtimeMin, currentMin, drink.caffeineMg, morningCoffee, sensitivity],
  );

  function handleIcs() {
    const cutoffMin =
      sim.cutoff.cutoffAbsMinutes ?? Math.max(0, bedtimeMin - 8 * 60);
    const ics = generateCutoffAlarmIcs({
      cutoffTimeMinutes: cutoffMin,
      bedtimeMinutes: bedtimeMin,
      drinkNameKo: drink.nameKo,
      drinkCaffeineMg: drink.caffeineMg,
      sensitivityLabelKo: SENSITIVITY_PRESETS[sensitivity].labelKo,
      reminderLeadMinutes: 15,
      siteUrl:
        typeof window !== "undefined" ? window.location.href : undefined,
    });
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `caffeine-cutoff-${drink.id}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setNotice("이 음료의 마감 알람(.ics)을 내려받았습니다.");
  }

  return (
    <div className="rounded-2xl border border-[#e4ddd3] bg-white p-4 sm:p-6">
      <div className="grid gap-4 border-b border-[#ece6dc] pb-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="mini-time"
            className="block text-xs font-semibold text-[#57534e]"
          >
            마시는 시각 (KST)
          </label>
          <input
            id="mini-time"
            type="time"
            value={timeStr}
            onChange={(e) => setTimeStr(e.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-[#cfc6b8] bg-[#faf8f5] px-3 text-sm font-semibold tabular-nums"
          />
        </div>
        <div>
          <span className="block text-xs font-semibold text-[#57534e]">
            목표 취침 시각
          </span>
          <div className="mt-1.5 grid grid-cols-4 gap-1">
            {["22:00", "23:00", "00:00", "01:00"].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBedtimeStr(b)}
                className={`min-h-11 rounded-lg border text-xs font-semibold tabular-nums ${
                  bedtimeStr === b
                    ? "border-[#312e81] bg-[#312e81] text-white"
                    : "border-[#e4ddd3] bg-[#faf8f5] text-[#1c1917]"
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="block text-xs font-semibold text-[#57534e]">
            민감도
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-1">
            {(["fast", "standard", "sensitive"] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setSensitivity(lv)}
                className={`min-h-11 rounded-lg border text-xs font-semibold tabular-nums ${
                  sensitivity === lv
                    ? "border-[#5c331c] bg-[#5c331c] text-white"
                    : "border-[#e4ddd3] bg-[#faf8f5] text-[#1c1917]"
                }`}
              >
                {lv === "fast" ? "4h" : lv === "standard" ? "5h" : "7h"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-[#1c1917]">
        <input
          type="checkbox"
          checked={morningCoffee}
          onChange={(e) => setMorningCoffee(e.target.checked)}
          className="h-4 w-4 accent-[#5c331c]"
        />
        오전 9시 아메리카노 1잔(150mg) 누적 포함
      </label>

      <div className="mt-4 grid items-center gap-5 md:grid-cols-[230px_1fr]">
        <div className="flex justify-center rounded-xl border border-[#ece6dc] bg-[#faf8f5] p-3">
          <CaffeineCupSvg
            residualAtBedtimeMg={sim.residualAtBedtimeMg}
            thresholdMg={SLEEP_THRESHOLD_MG}
            bedtimeLabel={sim.bedtimeTimeLabel}
            drinkType={drink.drinkType}
            drinkNameKo={drink.nameKo}
          />
        </div>
        <div className="space-y-3">
          <p className="text-lg font-bold tracking-[-0.02em] text-[#1c1917] tabular-nums">
            {sim.exceedsBedtimeThreshold
              ? `${bedtimeStr} 잔류 ${sim.residualAtBedtimeMg.toFixed(1)}mg (수면 경계 50mg 초과)`
              : `${bedtimeStr} 잔류 ${sim.residualAtBedtimeMg.toFixed(1)}mg (안전 통과)`}
          </p>
          <p className="text-sm text-[#57534e] tabular-nums">
            {sim.cutoff.status === "always_safe"
              ? "카페인 0mg으로 시각 제한 없이 마실 수 있습니다."
              : sim.cutoff.status === "already_exceeded"
                ? "기존 오전 섭취만으로 이미 취침 시 50mg을 초과합니다."
                : `오늘 마감 시각: ${sim.cutoff.cutoffTimeLabel} · 50mg 이하 도달: ${
                    sim.safeSleep.dayOffset > 0 ? "다음 날 " : ""
                  }${sim.safeSleep.safeSleepTimeLabel}`}
          </p>
          <button
            type="button"
            onClick={handleIcs}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#1e293b] px-4 text-sm font-semibold text-white hover:bg-[#0f172a]"
          >
            <CalendarAlarmIcon className="h-4 w-4" />
            이 음료 마감 알람 (.ics) 내려받기
          </button>
          {notice && <p className="text-xs font-medium text-[#0f766e]">{notice}</p>}
        </div>
      </div>

      <div className="mt-5">
        <CaffeineCurveSvg
          curve={sim.curve}
          bedtimeAbsMinutes={sim.bedtimeAbsMinutes}
          bedtimeLabel={sim.bedtimeTimeLabel}
          residualAtBedtimeMg={sim.residualAtBedtimeMg}
          safeSleepAbsMinutes={sim.safeSleep.safeSleepAbsMinutes}
          safeSleepLabel={sim.safeSleep.safeSleepTimeLabel}
          currentTimeMinutes={currentMin}
          thresholdMg={SLEEP_THRESHOLD_MG}
        />
      </div>
    </div>
  );
}
