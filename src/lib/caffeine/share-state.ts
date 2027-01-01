import {
  formatMinutesToTime,
  parseTimeToMinutes,
  type CaffeineIntake,
  type SensitivityLevel,
} from "@/lib/caffeine/pharmacokinetics";

export interface DailyCupEntry {
  id: string;
  timeMinutes: number;
  caffeineMg: number;
  label: string;
}

export const QUICK_ADD_CUP_PRESETS: ReadonlyArray<{
  presetId: string;
  timeStr: string;
  timeMinutes: number;
  caffeineMg: number;
  label: string;
}> = [
  {
    presetId: "morning-americano",
    timeStr: "09:00",
    timeMinutes: 9 * 60,
    caffeineMg: 150,
    label: "아메리카노",
  },
  {
    presetId: "lunch-latte",
    timeStr: "12:30",
    timeMinutes: 12 * 60 + 30,
    caffeineMg: 75,
    label: "카페 라떼",
  },
  {
    presetId: "afternoon-energy",
    timeStr: "14:00",
    timeMinutes: 14 * 60,
    caffeineMg: 100,
    label: "에너지음료",
  },
  {
    presetId: "afternoon-tea",
    timeStr: "14:30",
    timeMinutes: 14 * 60 + 30,
    caffeineMg: 45,
    label: "홍차·녹차",
  },
];

const MAX_DAILY_CUPS = 8;
const MAX_SINGLE_CUP_MG = 600;

function sanitizeCupLabel(raw: string): string {
  const cleaned = raw.replace(/[,:~]/g, " ").trim().slice(0, 24);
  return cleaned.length > 0 ? cleaned : "음료";
}

/**
 * Encodes multi-cup daily intakes into a compact, readable query param value.
 * Format: "0900-150-아메리카노,1230-75-카페 라떼"
 */
export function encodeCupsParam(cups: readonly DailyCupEntry[]): string {
  return cups
    .slice(0, MAX_DAILY_CUPS)
    .map((cup) => {
      const hhmm = formatMinutesToTime(cup.timeMinutes).timeLabel.replace(":", "");
      const mg = Math.max(0, Math.min(MAX_SINGLE_CUP_MG, Math.round(cup.caffeineMg)));
      const label = sanitizeCupLabel(cup.label);
      return `${hhmm}-${mg}-${label}`;
    })
    .join(",");
}

/**
 * Parses `?cups=...` query parameter (and optional legacy `?morning=1`) safely.
 */
export function decodeCupsParam(
  cupsRaw?: string | null,
  legacyMorning?: boolean,
): DailyCupEntry[] {
  if (cupsRaw && cupsRaw.trim().length > 0) {
    const entries: DailyCupEntry[] = [];
    const tokens = cupsRaw.split(",").slice(0, MAX_DAILY_CUPS);
    tokens.forEach((token, idx) => {
      const match = /^(\d{4})-(\d{1,3})(?:-(.+))?$/.exec(token.trim());
      if (!match) return;
      const hhmm = match[1] ?? "";
      const hh = Number.parseInt(hhmm.slice(0, 2), 10);
      const mm = Number.parseInt(hhmm.slice(2, 4), 10);
      const mg = Number.parseInt(match[2] ?? "", 10);
      if (
        !Number.isFinite(hh) ||
        !Number.isFinite(mm) ||
        hh < 0 ||
        hh > 23 ||
        mm < 0 ||
        mm > 59 ||
        !Number.isFinite(mg) ||
        mg <= 0
      ) {
        return;
      }
      entries.push({
        id: `cup-${idx}-${hhmm}-${mg}`,
        timeMinutes: hh * 60 + mm,
        caffeineMg: Math.min(MAX_SINGLE_CUP_MG, mg),
        label: sanitizeCupLabel(match[3] ?? "커피"),
      });
    });
    return entries;
  }

  if (legacyMorning) {
    return [
      {
        id: "cup-morning-default",
        timeMinutes: 9 * 60,
        caffeineMg: 150,
        label: "아메리카노",
      },
    ];
  }

  return [];
}

export function cupsToIntakes(cups: readonly DailyCupEntry[]): CaffeineIntake[] {
  return cups.map((c) => ({
    timeMinutes: c.timeMinutes,
    caffeineMg: c.caffeineMg,
    label: c.label,
  }));
}

export function hasMorningDefaultCup(cups: readonly DailyCupEntry[]): boolean {
  return cups.some(
    (c) => c.timeMinutes === 9 * 60 && c.caffeineMg === 150,
  );
}

export function buildShareQueryParams(input: {
  drinkId: string;
  timeStr: string;
  bedtimeStr: string;
  sensitivity: SensitivityLevel;
  cups: readonly DailyCupEntry[];
}): URLSearchParams {
  const params = new URLSearchParams({
    drink: input.drinkId,
    time: input.timeStr,
    bed: input.bedtimeStr,
    hl: input.sensitivity,
    shared: "1",
  });
  if (input.cups.length > 0) {
    params.set("cups", encodeCupsParam(input.cups));
  }
  return params;
}

export function parseCustomCupInput(
  timeStr: string,
  mgRaw: number,
  label: string,
): DailyCupEntry | null {
  try {
    const timeMinutes = parseTimeToMinutes(timeStr);
    const caffeineMg = Math.round(mgRaw);
    if (!Number.isFinite(caffeineMg) || caffeineMg <= 0 || caffeineMg > MAX_SINGLE_CUP_MG) {
      return null;
    }
    return {
      id: `cup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timeMinutes,
      caffeineMg,
      label: sanitizeCupLabel(label),
    };
  } catch {
    return null;
  }
}
