import { describe, expect, it } from "vitest";
import { simulateCaffeineSnapshot } from "@/lib/caffeine/pharmacokinetics";
import {
  buildShareQueryParams,
  cupsToIntakes,
  decodeCupsParam,
  encodeCupsParam,
  hasMorningDefaultCup,
  parseCustomCupInput,
  type DailyCupEntry,
} from "@/lib/caffeine/share-state";

describe("multi-cup daily stack and share state codec", () => {
  it("round-trips multi-cup entries cleanly through URL query encoding", () => {
    const cups: DailyCupEntry[] = [
      { id: "c1", timeMinutes: 9 * 60, caffeineMg: 150, label: "아메리카노" },
      { id: "c2", timeMinutes: 12 * 60 + 30, caffeineMg: 75, label: "카페 라떼" },
      { id: "c3", timeMinutes: 14 * 60, caffeineMg: 100, label: "에너지음료" },
    ];

    const encoded = encodeCupsParam(cups);
    expect(encoded).toBe("0900-150-아메리카노,1230-75-카페 라떼,1400-100-에너지음료");

    const decoded = decodeCupsParam(encoded);
    expect(decoded).toHaveLength(3);
    expect(decoded[0]).toMatchObject({ timeMinutes: 540, caffeineMg: 150, label: "아메리카노" });
    expect(decoded[1]).toMatchObject({ timeMinutes: 750, caffeineMg: 75, label: "카페 라떼" });
    expect(decoded[2]).toMatchObject({ timeMinutes: 840, caffeineMg: 100, label: "에너지음료" });
    expect(hasMorningDefaultCup(decoded)).toBe(true);
  });

  it("supports legacy morning=1 fallback and ignores malformed tokens safely", () => {
    const legacy = decodeCupsParam(undefined, true);
    expect(legacy).toHaveLength(1);
    expect(legacy[0]).toMatchObject({ timeMinutes: 540, caffeineMg: 150 });

    const dirty = decodeCupsParam("9999-150-bad,1300-0-zero,1400-900-capped,badtoken");
    expect(dirty).toHaveLength(1);
    expect(dirty[0]).toMatchObject({ timeMinutes: 840, caffeineMg: 600, label: "capped" });
  });

  it("builds share query params with shared=1 and feeds multi-cup intakes into pharmacokinetics", () => {
    const cups = decodeCupsParam("0900-150-아메리카노,1230-75-라떼");
    const params = buildShareQueryParams({
      drinkId: "mega-ice-americano",
      timeStr: "16:00",
      bedtimeStr: "23:00",
      sensitivity: "standard",
      cups,
    });

    expect(params.get("shared")).toBe("1");
    expect(params.get("drink")).toBe("mega-ice-americano");
    expect(params.get("cups")).toBe("0900-150-아메리카노,1230-75-라떼");

    const sim = simulateCaffeineSnapshot({
      currentTimeMinutes: 16 * 60,
      bedtimeMinutes: 23 * 60,
      existingIntakes: cupsToIntakes(cups),
      plannedDrinkMg: 200,
      sensitivity: "standard",
    });

    // 09:00 150mg -> 21.5mg; 12:30 75mg -> 17.5mg; 16:00 200mg -> 75.8mg => ~114.8mg
    expect(sim.residualAtBedtimeWithoutPlannedMg).toBeCloseTo(39.0, 1);
    expect(sim.residualAtBedtimeMg).toBeCloseTo(114.8, 1);
    expect(sim.exceedsBedtimeThreshold).toBe(true);
  });

  it("validates custom cup inputs and rejects out-of-range values", () => {
    const valid = parseCustomCupInput("13:15", 125.4, "콜드브루");
    expect(valid).not.toBeNull();
    expect(valid?.timeMinutes).toBe(13 * 60 + 15);
    expect(valid?.caffeineMg).toBe(125);

    expect(parseCustomCupInput("25:00", 100, "invalid")).toBeNull();
    expect(parseCustomCupInput("13:00", 0, "zero")).toBeNull();
    expect(parseCustomCupInput("13:00", 700, "too-high")).toBeNull();
  });
});
