import { describe, expect, it } from "vitest";
import {
  DRINK_CATALOG,
  findSafeAlternatives,
  getDrinkById,
  getDrinksByCategory,
  getDrinksByEntitySlug,
} from "@/lib/caffeine/catalog";
import { parseTimeToMinutes, SLEEP_THRESHOLD_MG } from "@/lib/caffeine/pharmacokinetics";

describe("caffeine drink catalog", () => {
  it("contains unique IDs and officially bounded caffeine ranges with GenRank slugs", () => {
    const ids = new Set<string>();
    for (const drink of DRINK_CATALOG) {
      expect(ids.has(drink.id)).toBe(false);
      ids.add(drink.id);
      expect(drink.genrankEntitySlug.trim().length).toBeGreaterThan(0);
      expect(drink.sourceUrl.startsWith("https://")).toBe(true);
      expect(drink.servingMl).toBeGreaterThan(0);
      expect(drink.caffeineMg).toBeGreaterThanOrEqual(drink.caffeineRangeMg[0]);
      expect(drink.caffeineMg).toBeLessThanOrEqual(drink.caffeineRangeMg[1]);
    }
    expect(DRINK_CATALOG.length).toBeGreaterThanOrEqual(35);
  });

  it("supports lookups by id, category, and verified GenRank entity slug", () => {
    expect(getDrinkById("starbucks-americano-tall")?.caffeineMg).toBe(150);
    expect(getDrinksByCategory("products-food-tea").length).toBeGreaterThanOrEqual(6);
    expect(getDrinksByEntitySlug("osulloc").length).toBeGreaterThanOrEqual(3);
    expect(getDrinksByEntitySlug("메가커피").length).toBeGreaterThanOrEqual(2);
  });

  it("recommends only drinks that keep bedtime residual <= 50mg and prefers same-category safe swaps", () => {
    // 16:00 after a morning 09:00 150mg coffee, bedtime 23:00 (t1/2=5h)
    const alternatives = findSafeAlternatives({
      currentTimeMinutes: parseTimeToMinutes("16:00"),
      bedtimeMinutes: parseTimeToMinutes("23:00"),
      existingIntakes: [{ timeMinutes: parseTimeToMinutes("09:00"), caffeineMg: 150 }],
      halfLifeHours: 5,
      excludeDrinkId: "starbucks-americano-tall",
      preferredCategoryKey: "places-cafes",
      limit: 6,
    });

    expect(alternatives.length).toBeGreaterThan(0);
    for (const rec of alternatives) {
      expect(rec.drink.id).not.toBe("starbucks-americano-tall");
      expect(rec.projectedResidualAtBedtimeMg).toBeLessThanOrEqual(SLEEP_THRESHOLD_MG);
      expect(rec.marginBelowThresholdMg).toBeGreaterThanOrEqual(0);
    }
    // Same-category decaf cafe swaps should rank first
    expect(alternatives[0]?.sameCategory).toBe(true);
    expect(alternatives[0]?.drink.isLowCaffeine).toBe(true);
  });

  it("returns only caffeine-free or near-zero drinks right before bedtime when residual is near 45mg", () => {
    const lateAlts = findSafeAlternatives({
      currentTimeMinutes: parseTimeToMinutes("22:30"),
      bedtimeMinutes: parseTimeToMinutes("23:00"),
      existingIntakes: [{ timeMinutes: parseTimeToMinutes("13:00"), caffeineMg: 180 }],
      halfLifeHours: 5,
      limit: 10,
    });

    expect(lateAlts.length).toBeGreaterThan(0);
    for (const rec of lateAlts) {
      expect(rec.projectedResidualAtBedtimeMg).toBeLessThanOrEqual(SLEEP_THRESHOLD_MG);
      expect(rec.drink.caffeineMg).toBeLessThanOrEqual(10);
    }
  });
});
