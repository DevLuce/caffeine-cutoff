import { describe, expect, it } from "vitest";
import {
  auditPastedAiAnswer,
  PASTE_AUDIT_PRESETS,
} from "@/lib/caffeine/paste-auditor";

describe("Paste-to-Audit deterministic AI answer parser", () => {
  it("flags Gemini Osulloc Moonwalk caffeine-free misguidance and extracts official tea", () => {
    const preset = PASTE_AUDIT_PRESETS.find((p) => p.id === "gemini-moonwalk")!;
    const result = auditPastedAiAnswer({
      text: preset.sampleText,
      currentTimeMinutes: 16 * 60,
      bedtimeMinutes: 23 * 60,
      sensitivity: "standard",
      existingIntakes: [],
      questionSlugHint: preset.questionSlug,
    });

    expect(result.isEmpty).toBe(false);
    expect(result.mentionsMg).toBe(false);
    expect(
      result.flaggedClaims.some((c) => c.code === "moonwalk_rooibos_caffeine_free"),
    ).toBe(true);
    expect(
      result.detectedDrinks.some((d) => d.drink.id === "osulloc-moonwalk"),
    ).toBe(true);
    expect(result.highlightedSegments.some((s) => s.severity === "warn")).toBe(
      true,
    );
  });

  it("flags Naver AI zero-sugar 100mg drink as low-caffeine error and computes bedtime excess with morning coffee", () => {
    const preset = PASTE_AUDIT_PRESETS.find((p) => p.id === "naver-hot6-zero")!;
    const result = auditPastedAiAnswer({
      text: preset.sampleText,
      currentTimeMinutes: 16 * 60,
      bedtimeMinutes: 23 * 60,
      sensitivity: "standard",
      existingIntakes: [{ timeMinutes: 9 * 60, caffeineMg: 150 }],
      questionSlugHint: preset.questionSlug,
    });

    expect(
      result.flaggedClaims.some((c) => c.code === "zero_sugar_as_low_caffeine"),
    ).toBe(true);
    expect(
      result.flaggedClaims.some((c) => c.code === "bacchus_caffeine_free"),
    ).toBe(true);
    expect(result.worstDrink?.exceedsThreshold).toBe(true);
    expect(result.safeAlternatives.length).toBeGreaterThan(0);
    expect(
      result.safeAlternatives.every((alt) => alt.projectedResidualAtBedtimeMg <= 50),
    ).toBe(true);
  });

  it("flags US 160mg spec mismatch in Claude preset and computes Mega MGC 200mg residual", () => {
    const preset = PASTE_AUDIT_PRESETS.find((p) => p.id === "claude-us-spec")!;
    const result = auditPastedAiAnswer({
      text: preset.sampleText,
      currentTimeMinutes: 16 * 60,
      bedtimeMinutes: 23 * 60,
      sensitivity: "standard",
      existingIntakes: [],
      questionSlugHint: preset.questionSlug,
    });

    expect(
      result.flaggedClaims.some((c) => c.code === "us_spec_mismatch"),
    ).toBe(true);
    const mega = result.detectedDrinks.find(
      (d) => d.drink.id === "mega-ice-americano",
    );
    expect(mega).toBeDefined();
    expect(mega?.exceedsThreshold).toBe(true);
    expect(mega?.residualAtBedtimeMg).toBeGreaterThan(70);
  });

  it("handles empty input cleanly without throwing", () => {
    const result = auditPastedAiAnswer({
      text: "   ",
      currentTimeMinutes: 16 * 60,
      bedtimeMinutes: 23 * 60,
      sensitivity: "standard",
      existingIntakes: [],
    });
    expect(result.isEmpty).toBe(true);
    expect(result.detectedDrinks).toEqual([]);
  });
});
