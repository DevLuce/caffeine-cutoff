import { describe, expect, it } from "vitest";
import {
  buildCaffeineCurve,
  caffeineRemainingAt,
  computeCutoffTime,
  computeSafeSleepTime,
  evaluateDailyLimit,
  formatMinutesToTime,
  parseTimeToMinutes,
  resolveBedtimeAbsoluteMinutes,
  simulateCaffeineSnapshot,
  SLEEP_THRESHOLD_MG,
} from "@/lib/caffeine/pharmacokinetics";

describe("pharmacokinetics", () => {
  it("computes exact first-order decay across 4h, 5h, and 7h half-lives", () => {
    const intake = [{ timeMinutes: 16 * 60, caffeineMg: 200 }];
    // Exactly 1 half-life later -> 100mg
    expect(caffeineRemainingAt(intake, 20 * 60, 4)).toBeCloseTo(100, 5);
    expect(caffeineRemainingAt(intake, 21 * 60, 5)).toBeCloseTo(100, 5);
    expect(caffeineRemainingAt(intake, 23 * 60, 7)).toBeCloseTo(100, 5);

    // Starbucks Tall Americano (150mg) at 16:00 -> 23:00 (7h elapsed, t1/2=5h)
    const starbucks = [{ timeMinutes: 16 * 60, caffeineMg: 150 }];
    expect(caffeineRemainingAt(starbucks, 23 * 60, 5)).toBeCloseTo(
      150 * Math.pow(0.5, 7 / 5),
      5,
    );
    expect(caffeineRemainingAt(starbucks, 23 * 60, 5)).toBeGreaterThan(SLEEP_THRESHOLD_MG);
  });

  it("ignores intakes occurring after the target time and clamps negative mg to 0", () => {
    const intakes = [
      { timeMinutes: 18 * 60, caffeineMg: 150 },
      { timeMinutes: 10 * 60, caffeineMg: -50 },
    ];
    expect(caffeineRemainingAt(intakes, 15 * 60, 5)).toBe(0);
  });

  it("handles cumulative morning + afternoon intakes accurately", () => {
    // Morning 09:00 150mg + Afternoon 16:00 100mg (e.g. Monster Ultra)
    // At 23:00 (t1/2=5h): 150*0.5^(14/5) + 100*0.5^(7/5) = 21.539 + 37.893 = 59.43mg (>50mg!)
    const sim = simulateCaffeineSnapshot({
      currentTimeMinutes: parseTimeToMinutes("16:00"),
      bedtimeMinutes: parseTimeToMinutes("23:00"),
      existingIntakes: [{ timeMinutes: parseTimeToMinutes("09:00"), caffeineMg: 150 }],
      plannedDrinkMg: 100,
      sensitivity: "standard",
    });

    expect(sim.residualAtBedtimeWithoutPlannedMg).toBeCloseTo(21.5, 1);
    expect(sim.residualAtBedtimeMg).toBeCloseTo(59.4, 1);
    expect(sim.exceedsBedtimeThreshold).toBe(true);
    expect(sim.sleepDelay.level).toBe("warning");
  });

  it("handles post-midnight bedtimes (e.g. 01:00) cleanly", () => {
    const bedtimeAbs = resolveBedtimeAbsoluteMinutes(
      parseTimeToMinutes("01:00"),
      parseTimeToMinutes("16:00"),
    );
    expect(bedtimeAbs).toBe(25 * 60); // 1500 min = next day 01:00

    // 150mg at 16:00 -> 01:00 (9 hours later, t1/2=5h): 150 * 0.5^(9/5) = 43.08mg (safe!)
    const sim = simulateCaffeineSnapshot({
      currentTimeMinutes: parseTimeToMinutes("16:00"),
      bedtimeMinutes: parseTimeToMinutes("01:00"),
      existingIntakes: [],
      plannedDrinkMg: 150,
      sensitivity: "standard",
    });
    expect(sim.bedtimeDayOffset).toBe(1);
    expect(sim.bedtimeTimeLabel).toBe("01:00");
    expect(sim.residualAtBedtimeMg).toBeCloseTo(43.1, 1);
    expect(sim.exceedsBedtimeThreshold).toBe(false);
    expect(sim.cutoff.status).toBe("cutoff_computed");
    expect(sim.cutoff.isPastCutoff).toBe(false);
  });

  it("computes cutoff time for high-caffeine drinks, decaf (0~10mg), and already-exceeded states", () => {
    // 0mg herbal tea -> always_safe
    const herbal = computeCutoffTime({
      drinkMg: 0,
      existingIntakes: [],
      bedtimeMinutes: 23 * 60,
      referenceMinutes: 21 * 60,
      halfLifeHours: 5,
    });
    expect(herbal.status).toBe("always_safe");
    expect(herbal.isPastCutoff).toBe(false);

    // 10mg decaf -> safe_until_bedtime
    const decaf = computeCutoffTime({
      drinkMg: 10,
      existingIntakes: [],
      bedtimeMinutes: 23 * 60,
      referenceMinutes: 21 * 60,
      halfLifeHours: 5,
    });
    expect(decaf.status).toBe("safe_until_bedtime");
    expect(decaf.cutoffTimeLabel).toBe("23:00");

    // 200mg Mega Coffee at 23:00 bedtime (t1/2=5h): needs 2 half-lives = 10h -> 13:00 cutoff!
    const mega = computeCutoffTime({
      drinkMg: 200,
      existingIntakes: [],
      bedtimeMinutes: 23 * 60,
      referenceMinutes: 16 * 60,
      halfLifeHours: 5,
    });
    expect(mega.status).toBe("cutoff_computed");
    expect(mega.cutoffTimeLabel).toBe("13:00");
    expect(mega.hoursBeforeBedtime).toBe(10);
    expect(mega.isPastCutoff).toBe(true);

    // Already exceeded from an earlier 300mg intake at 18:00 (23:00 residual = 150mg > 50mg)
    const exceeded = computeCutoffTime({
      drinkMg: 100,
      existingIntakes: [{ timeMinutes: 18 * 60, caffeineMg: 300 }],
      bedtimeMinutes: 23 * 60,
      referenceMinutes: 19 * 60,
      halfLifeHours: 5,
    });
    expect(exceeded.status).toBe("already_exceeded");
    expect(exceeded.cutoffAbsMinutes).toBeNull();
    expect(exceeded.isPastCutoff).toBe(true);
  });

  it("computes exact safe sleep time where residual crosses <= 50mg", () => {
    const intakes = [{ timeMinutes: 16 * 60, caffeineMg: 200 }];
    // 200mg -> 50mg takes exactly 2 half-lives = 10h -> 02:00 next day!
    const safe = computeSafeSleepTime({
      intakes,
      fromAbsMinutes: 16 * 60,
      halfLifeHours: 5,
    });
    expect(safe.alreadySafe).toBe(false);
    expect(safe.safeSleepTimeLabel).toBe("02:00");
    expect(safe.dayOffset).toBe(1);
    expect(caffeineRemainingAt(intakes, safe.safeSleepAbsMinutes, 5)).toBeLessThanOrEqual(50);
    expect(caffeineRemainingAt(intakes, safe.safeSleepAbsMinutes - 1, 5)).toBeGreaterThan(50);
  });

  it("generates a 24-hour curve and evaluates MFDS daily limits for adult/pregnant/teen", () => {
    const curve = buildCaffeineCurve({
      intakes: [{ timeMinutes: 9 * 60, caffeineMg: 200 }],
      startAbsMinutes: 9 * 60,
      durationHours: 24,
      stepMinutes: 30,
      halfLifeHours: 5,
    });
    expect(curve).toHaveLength(49);
    expect(curve[0]?.residualMg).toBe(200);
    expect(curve[10]?.residualMg).toBe(100); // +5h
    expect(curve[20]?.residualMg).toBe(50); // +10h
    expect(curve[20]?.exceedsThreshold).toBe(false);

    expect(evaluateDailyLimit({ totalIntakeMg: 400, profile: "adult" })).toMatchObject({
      limitMg: 400,
      percent: 100,
      exceeded: false,
      remainingMg: 0,
    });
    expect(evaluateDailyLimit({ totalIntakeMg: 310, profile: "pregnant" })).toMatchObject({
      limitMg: 300,
      exceeded: true,
    });
    expect(
      evaluateDailyLimit({ totalIntakeMg: 150, profile: "teen", teenWeightKg: 50 }),
    ).toMatchObject({
      limitMg: 125,
      percent: 120,
      exceeded: true,
    });
  });

  it("validates time parsing and day-offset formatting", () => {
    expect(parseTimeToMinutes("00:00")).toBe(0);
    expect(parseTimeToMinutes("23:59")).toBe(1439);
    expect(() => parseTimeToMinutes("24:00")).toThrow();
    expect(formatMinutesToTime(1505)).toEqual({ timeLabel: "01:05", dayOffset: 1 });
  });
});
