export type SensitivityLevel = "fast" | "standard" | "sensitive";

export type DailyLimitProfile = "adult" | "pregnant" | "teen";

export const SLEEP_THRESHOLD_MG = 50;

export const SENSITIVITY_PRESETS: Record<
  SensitivityLevel,
  { halfLifeHours: number; labelKo: string; descriptionKo: string }
> = {
  fast: {
    halfLifeHours: 4,
    labelKo: "빠름 (반감기 4시간)",
    descriptionKo: "카페인 분해가 빠른 편 (CYP1A2 빠른 대사)",
  },
  standard: {
    halfLifeHours: 5,
    labelKo: "표준 (반감기 5시간)",
    descriptionKo: "성인 평균 카페인 반감기 기준",
  },
  sensitive: {
    halfLifeHours: 7,
    labelKo: "민감 (반감기 7시간)",
    descriptionKo: "커피 한 잔에도 잠이 잘 안 오는 느린 대사 기준",
  },
};

export interface CaffeineIntake {
  /** Minutes from 00:00 KST of the current day (0..1439, or negative for previous day). */
  timeMinutes: number;
  /** Caffeine amount in milligrams (>= 0). */
  caffeineMg: number;
  /** Optional label for reporting. */
  label?: string;
}

export interface SleepDelayEstimate {
  level: "safe" | "caution" | "warning" | "danger";
  labelKo: string;
  minMinutes: number;
  maxMinutes: number;
}

export interface CutoffCalculationResult {
  status: "always_safe" | "safe_until_bedtime" | "cutoff_computed" | "already_exceeded";
  cutoffAbsMinutes: number | null;
  cutoffTimeLabel: string | null;
  cutoffDayOffset: number;
  hoursBeforeBedtime: number | null;
  isPastCutoff: boolean;
  existingResidualAtBedtimeMg: number;
  remainingBudgetAtBedtimeMg: number;
}

export interface SafeSleepTimeResult {
  safeSleepAbsMinutes: number;
  safeSleepTimeLabel: string;
  dayOffset: number;
  minutesFromReference: number;
  alreadySafe: boolean;
}

export interface CaffeineCurvePoint {
  absMinutes: number;
  timeLabel: string;
  dayOffset: number;
  residualMg: number;
  exceedsThreshold: boolean;
}

export interface DailyLimitEvaluation {
  profile: DailyLimitProfile;
  limitMg: number;
  totalIntakeMg: number;
  ratio: number;
  percent: number;
  exceeded: boolean;
  remainingMg: number;
}

export interface CaffeineSimulationInput {
  /** Current time in KST minutes from 00:00 (0..1439). */
  currentTimeMinutes: number;
  /** Target bedtime in KST minutes from 00:00 (0..1439; values < 360 represent post-midnight). */
  bedtimeMinutes: number;
  /** Drinks already consumed today before the planned drink. */
  existingIntakes: readonly CaffeineIntake[];
  /** Planned drink caffeine (mg) to drink right now at currentTimeMinutes. */
  plannedDrinkMg: number;
  /** Sensitivity preset or custom half-life in hours. */
  sensitivity?: SensitivityLevel;
  halfLifeHours?: number;
  /** Threshold at bedtime in mg (default 50mg). */
  thresholdMg?: number;
  /** MFDS daily limit profile (default "adult"). */
  dailyLimitProfile?: DailyLimitProfile;
  /** Used when dailyLimitProfile === "teen" (default 50kg -> 125mg). */
  teenWeightKg?: number;
}

export interface CaffeineSimulationResult {
  halfLifeHours: number;
  thresholdMg: number;
  currentTimeMinutes: number;
  bedtimeAbsMinutes: number;
  bedtimeTimeLabel: string;
  bedtimeDayOffset: number;
  isPastBedtime: boolean;
  residualNowMg: number;
  residualAtBedtimeWithoutPlannedMg: number;
  residualAtBedtimeMg: number;
  exceedsBedtimeThreshold: boolean;
  excessAboveThresholdMg: number;
  sleepDelay: SleepDelayEstimate;
  cutoff: CutoffCalculationResult;
  safeSleep: SafeSleepTimeResult;
  dailyLimit: DailyLimitEvaluation;
  curve: CaffeineCurvePoint[];
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function parseTimeToMinutes(hhmm: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) {
    throw new Error(`Invalid HH:MM time string: "${hhmm}"`);
  }
  const hours = Number.parseInt(match[1] ?? "", 10);
  const minutes = Number.parseInt(match[2] ?? "", 10);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new Error(`Time out of range (00:00..23:59): "${hhmm}"`);
  }
  return hours * 60 + minutes;
}

export function formatMinutesToTime(absMinutes: number): {
  timeLabel: string;
  dayOffset: number;
} {
  const floored = Math.floor(absMinutes);
  const dayOffset = Math.floor(floored / 1440);
  const minuteOfDay = ((floored % 1440) + 1440) % 1440;
  const hh = Math.floor(minuteOfDay / 60);
  const mm = minuteOfDay % 60;
  return {
    timeLabel: `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`,
    dayOffset,
  };
}

/**
 * Resolves a clock bedtime (0..1439) to an absolute minute offset on the day timeline.
 * Post-midnight bedtimes (00:00..05:59) shift to +1440 when reference time is >= 06:00.
 */
export function resolveBedtimeAbsoluteMinutes(
  bedtimeMinutes: number,
  referenceMinutes: number,
): number {
  const normalizedBed = ((Math.floor(bedtimeMinutes) % 1440) + 1440) % 1440;
  const normalizedRef = ((Math.floor(referenceMinutes) % 1440) + 1440) % 1440;

  if (normalizedBed < 360) {
    if (normalizedRef >= 360) {
      return normalizedBed + 1440;
    }
    return normalizedBed >= normalizedRef ? normalizedBed : normalizedBed + 1440;
  }

  return normalizedBed;
}

export function resolveHalfLifeHours(
  sensitivity: SensitivityLevel = "standard",
  overrideHalfLifeHours?: number,
): number {
  const raw = overrideHalfLifeHours ?? SENSITIVITY_PRESETS[sensitivity].halfLifeHours;
  if (!Number.isFinite(raw) || raw <= 0) {
    throw new Error(`Half-life must be a positive finite number, received: ${raw}`);
  }
  return raw;
}

/**
 * First-order pharmacokinetic caffeine decay:
 * C(t) = sum_{t_i <= t} C_i * 0.5^((t - t_i) / (60 * t_{1/2}))
 */
export function caffeineRemainingAt(
  intakes: readonly CaffeineIntake[],
  targetAbsMinutes: number,
  halfLifeHours: number,
): number {
  if (!Number.isFinite(halfLifeHours) || halfLifeHours <= 0) {
    throw new Error(`Half-life must be positive, received ${halfLifeHours}`);
  }

  let total = 0;
  const halfLifeMinutes = halfLifeHours * 60;

  for (const intake of intakes) {
    const mg = Math.max(0, intake.caffeineMg);
    if (mg === 0) continue;
    const elapsedMinutes = targetAbsMinutes - intake.timeMinutes;
    if (elapsedMinutes < 0) continue;
    total += mg * Math.pow(0.5, elapsedMinutes / halfLifeMinutes);
  }

  return total;
}

export function estimateSleepDelay(residualMgAtBedtime: number): SleepDelayEstimate {
  const mg = Math.max(0, residualMgAtBedtime);
  if (mg < 25) {
    return {
      level: "safe",
      labelKo: "수면 방해 가능성 낮음",
      minMinutes: 0,
      maxMinutes: 0,
    };
  }
  if (mg <= SLEEP_THRESHOLD_MG) {
    return {
      level: "caution",
      labelKo: "가벼운 각성 가능",
      minMinutes: 5,
      maxMinutes: 15,
    };
  }
  if (mg <= 100) {
    return {
      level: "warning",
      labelKo: "입면 지연 주의 구간",
      minMinutes: 20,
      maxMinutes: 45,
    };
  }
  return {
    level: "danger",
    labelKo: "깊은 수면 방해 위험 구간",
    minMinutes: 45,
    maxMinutes: 90,
  };
}

export function computeCutoffTime(params: {
  drinkMg: number;
  existingIntakes: readonly CaffeineIntake[];
  bedtimeMinutes: number;
  referenceMinutes: number;
  halfLifeHours: number;
  thresholdMg?: number;
}): CutoffCalculationResult {
  const thresholdMg = params.thresholdMg ?? SLEEP_THRESHOLD_MG;
  const drinkMg = Math.max(0, params.drinkMg);
  const bedtimeAbs = resolveBedtimeAbsoluteMinutes(
    params.bedtimeMinutes,
    params.referenceMinutes,
  );

  const existingResidual = caffeineRemainingAt(
    params.existingIntakes,
    bedtimeAbs,
    params.halfLifeHours,
  );
  const remainingBudget = thresholdMg - existingResidual;

  if (drinkMg === 0) {
    const formatted = formatMinutesToTime(bedtimeAbs);
    return {
      status: "always_safe",
      cutoffAbsMinutes: bedtimeAbs,
      cutoffTimeLabel: formatted.timeLabel,
      cutoffDayOffset: formatted.dayOffset,
      hoursBeforeBedtime: 0,
      isPastCutoff: false,
      existingResidualAtBedtimeMg: round1(existingResidual),
      remainingBudgetAtBedtimeMg: round1(Math.max(0, remainingBudget)),
    };
  }

  if (remainingBudget <= 0) {
    return {
      status: "already_exceeded",
      cutoffAbsMinutes: null,
      cutoffTimeLabel: null,
      cutoffDayOffset: 0,
      hoursBeforeBedtime: null,
      isPastCutoff: true,
      existingResidualAtBedtimeMg: round1(existingResidual),
      remainingBudgetAtBedtimeMg: 0,
    };
  }

  if (drinkMg <= remainingBudget) {
    const formatted = formatMinutesToTime(bedtimeAbs);
    return {
      status: "safe_until_bedtime",
      cutoffAbsMinutes: bedtimeAbs,
      cutoffTimeLabel: formatted.timeLabel,
      cutoffDayOffset: formatted.dayOffset,
      hoursBeforeBedtime: 0,
      isPastCutoff: params.referenceMinutes > bedtimeAbs,
      existingResidualAtBedtimeMg: round1(existingResidual),
      remainingBudgetAtBedtimeMg: round1(remainingBudget),
    };
  }

  const requiredDecayHours =
    params.halfLifeHours * Math.log2(drinkMg / remainingBudget);
  const requiredDecayMinutes = Math.ceil(requiredDecayHours * 60);
  const cutoffAbs = bedtimeAbs - requiredDecayMinutes;
  const formatted = formatMinutesToTime(cutoffAbs);

  return {
    status: "cutoff_computed",
    cutoffAbsMinutes: cutoffAbs,
    cutoffTimeLabel: formatted.timeLabel,
    cutoffDayOffset: formatted.dayOffset,
    hoursBeforeBedtime: round1(requiredDecayHours),
    isPastCutoff: params.referenceMinutes > cutoffAbs,
    existingResidualAtBedtimeMg: round1(existingResidual),
    remainingBudgetAtBedtimeMg: round1(remainingBudget),
  };
}

export function computeSafeSleepTime(params: {
  intakes: readonly CaffeineIntake[];
  fromAbsMinutes: number;
  halfLifeHours: number;
  thresholdMg?: number;
}): SafeSleepTimeResult {
  const thresholdMg = params.thresholdMg ?? SLEEP_THRESHOLD_MG;
  const latestIntakeTime = params.intakes.reduce(
    (max, item) => (item.caffeineMg > 0 ? Math.max(max, item.timeMinutes) : max),
    params.fromAbsMinutes,
  );
  const anchorAbs = Math.max(params.fromAbsMinutes, latestIntakeTime);
  const residualAtAnchor = caffeineRemainingAt(
    params.intakes,
    anchorAbs,
    params.halfLifeHours,
  );

  if (residualAtAnchor <= thresholdMg) {
    const formatted = formatMinutesToTime(params.fromAbsMinutes);
    return {
      safeSleepAbsMinutes: params.fromAbsMinutes,
      safeSleepTimeLabel: formatted.timeLabel,
      dayOffset: formatted.dayOffset,
      minutesFromReference: 0,
      alreadySafe: true,
    };
  }

  const decayHours = params.halfLifeHours * Math.log2(residualAtAnchor / thresholdMg);
  const safeAbs = anchorAbs + Math.ceil(decayHours * 60);
  const formatted = formatMinutesToTime(safeAbs);

  return {
    safeSleepAbsMinutes: safeAbs,
    safeSleepTimeLabel: formatted.timeLabel,
    dayOffset: formatted.dayOffset,
    minutesFromReference: Math.max(0, safeAbs - params.fromAbsMinutes),
    alreadySafe: false,
  };
}

export function buildCaffeineCurve(params: {
  intakes: readonly CaffeineIntake[];
  startAbsMinutes: number;
  durationHours?: number;
  stepMinutes?: number;
  halfLifeHours: number;
  thresholdMg?: number;
}): CaffeineCurvePoint[] {
  const durationHours = params.durationHours ?? 24;
  const stepMinutes = params.stepMinutes ?? 30;
  const thresholdMg = params.thresholdMg ?? SLEEP_THRESHOLD_MG;
  const totalSteps = Math.floor((durationHours * 60) / stepMinutes);

  const points: CaffeineCurvePoint[] = [];
  for (let i = 0; i <= totalSteps; i += 1) {
    const absMinutes = params.startAbsMinutes + i * stepMinutes;
    const residual = caffeineRemainingAt(
      params.intakes,
      absMinutes,
      params.halfLifeHours,
    );
    const formatted = formatMinutesToTime(absMinutes);
    points.push({
      absMinutes,
      timeLabel: formatted.timeLabel,
      dayOffset: formatted.dayOffset,
      residualMg: round1(residual),
      exceedsThreshold: residual > thresholdMg,
    });
  }
  return points;
}

export function evaluateDailyLimit(params: {
  totalIntakeMg: number;
  profile?: DailyLimitProfile;
  teenWeightKg?: number;
}): DailyLimitEvaluation {
  const profile = params.profile ?? "adult";
  const totalIntakeMg = Math.max(0, params.totalIntakeMg);

  let limitMg: number;
  if (profile === "adult") {
    limitMg = 400;
  } else if (profile === "pregnant") {
    limitMg = 300;
  } else {
    const weight = Math.max(20, params.teenWeightKg ?? 50);
    limitMg = Math.round(weight * 2.5);
  }

  const ratio = limitMg > 0 ? totalIntakeMg / limitMg : 0;
  const percent = round1(ratio * 100);

  return {
    profile,
    limitMg,
    totalIntakeMg: round1(totalIntakeMg),
    ratio: Math.round(ratio * 1000) / 1000,
    percent,
    exceeded: totalIntakeMg > limitMg,
    remainingMg: round1(Math.max(0, limitMg - totalIntakeMg)),
  };
}

export function simulateCaffeineSnapshot(
  input: CaffeineSimulationInput,
): CaffeineSimulationResult {
  const halfLifeHours = resolveHalfLifeHours(
    input.sensitivity ?? "standard",
    input.halfLifeHours,
  );
  const thresholdMg = input.thresholdMg ?? SLEEP_THRESHOLD_MG;
  const bedtimeAbs = resolveBedtimeAbsoluteMinutes(
    input.bedtimeMinutes,
    input.currentTimeMinutes,
  );
  const isPastBedtime = input.currentTimeMinutes > bedtimeAbs;

  const plannedDrinkMg = Math.max(0, input.plannedDrinkMg);
  const combinedIntakes: CaffeineIntake[] = [
    ...input.existingIntakes,
    ...(plannedDrinkMg > 0
      ? [{ timeMinutes: input.currentTimeMinutes, caffeineMg: plannedDrinkMg }]
      : []),
  ];

  const evalBedtimeAbs = isPastBedtime ? input.currentTimeMinutes : bedtimeAbs;
  const residualNow = caffeineRemainingAt(
    combinedIntakes,
    input.currentTimeMinutes,
    halfLifeHours,
  );
  const residualAtBedtimeWithoutPlanned = caffeineRemainingAt(
    input.existingIntakes,
    evalBedtimeAbs,
    halfLifeHours,
  );
  const residualAtBedtime = caffeineRemainingAt(
    combinedIntakes,
    evalBedtimeAbs,
    halfLifeHours,
  );

  const cutoff = computeCutoffTime({
    drinkMg: plannedDrinkMg,
    existingIntakes: input.existingIntakes,
    bedtimeMinutes: input.bedtimeMinutes,
    referenceMinutes: input.currentTimeMinutes,
    halfLifeHours,
    thresholdMg,
  });

  const safeSleep = computeSafeSleepTime({
    intakes: combinedIntakes,
    fromAbsMinutes: input.currentTimeMinutes,
    halfLifeHours,
    thresholdMg,
  });

  const totalIntakeMg = combinedIntakes.reduce(
    (sum, item) => sum + Math.max(0, item.caffeineMg),
    0,
  );

  const dailyLimit = evaluateDailyLimit({
    totalIntakeMg,
    profile: input.dailyLimitProfile ?? "adult",
    teenWeightKg: input.teenWeightKg,
  });

  const curveStart = Math.min(
    input.currentTimeMinutes,
    ...input.existingIntakes.map((i) => i.timeMinutes),
  );
  const curve = buildCaffeineCurve({
    intakes: combinedIntakes,
    startAbsMinutes: Math.max(0, Math.floor(curveStart / 60) * 60),
    durationHours: 24,
    stepMinutes: 30,
    halfLifeHours,
    thresholdMg,
  });

  const formattedBed = formatMinutesToTime(bedtimeAbs);

  return {
    halfLifeHours,
    thresholdMg,
    currentTimeMinutes: input.currentTimeMinutes,
    bedtimeAbsMinutes: bedtimeAbs,
    bedtimeTimeLabel: formattedBed.timeLabel,
    bedtimeDayOffset: formattedBed.dayOffset,
    isPastBedtime,
    residualNowMg: round1(residualNow),
    residualAtBedtimeWithoutPlannedMg: round1(residualAtBedtimeWithoutPlanned),
    residualAtBedtimeMg: round1(residualAtBedtime),
    exceedsBedtimeThreshold: residualAtBedtime > thresholdMg,
    excessAboveThresholdMg: round1(Math.max(0, residualAtBedtime - thresholdMg)),
    sleepDelay: estimateSleepDelay(residualAtBedtime),
    cutoff,
    safeSleep,
    dailyLimit,
    curve,
  };
}
