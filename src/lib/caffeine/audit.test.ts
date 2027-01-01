import { describe, expect, it } from "vitest";
import {
  auditQuestionResponses,
  compareWeeklyEntities,
  detectCaffeineMgMention,
  detectKnownMisleadingClaims,
  detectSleepOrTimingWarning,
} from "@/lib/caffeine/audit";
import type { GenRankModelResponseRaw } from "@/lib/genrank/types";

describe("caffeine response audit engine", () => {
  it("distinguishes caffeine mg mentions from sodium/other nutrient mg mentions", () => {
    expect(detectCaffeineMgMention("몬스터 울트라 355mL는 카페인 100mg입니다.")).toBe(true);
    expect(detectCaffeineMgMention("레드불 한 캔에는 약 62.5mg이 들어 있습니다.")).toBe(true);
    expect(detectCaffeineMgMention("전해질 파우더 1포당 당류 0g, 나트륨 240mg이에요.")).toBe(
      false,
    );
    expect(detectSleepOrTimingWarning("오후 이후 섭취하면 불면이나 수면 방해가 생깁니다.")).toBe(
      true,
    );
    expect(detectSleepOrTimingWarning("고소하고 산미가 적은 원두입니다.")).toBe(false);
  });

  it("flags all four real Gate 0 misleading claim patterns deterministically", () => {
    const bacchus = detectKnownMisleadingClaims(
      "serpapi/naver-ai-overview",
      "food-energy-drinks-best-stamina-fatigue",
      "| 카페인 무첨가/피로 회복 | 박카스 계열 | 카페인 없이 피로 해소 |",
    );
    expect(bacchus.map((c) => c.code)).toContain("bacchus_caffeine_free");

    // Bacchus Decaf should NOT trigger the false-claim alert
    const bacchusDecaf = detectKnownMisleadingClaims(
      "google/gemini-3.5-flash-lite",
      "food-energy-drinks-best-caffeine-content",
      "박카스 디카페인은 카페인이 없는 무카페인 제품입니다.",
    );
    expect(bacchusDecaf.map((c) => c.code)).not.toContain("bacchus_caffeine_free");

    const moonwalk = detectKnownMisleadingClaims(
      "google/gemini-3.5-flash-lite",
      "tea-brands-relaxation-winding-down-ko",
      "오설록 달빛걷기: 페어 향이 퍼지는 루이보스 기반의 블렌딩 티로 카페인이 없어 저녁에 좋습니다.",
    );
    expect(moonwalk.map((c) => c.code)).toContain("moonwalk_rooibos_caffeine_free");

    const usSpec = detectKnownMisleadingClaims(
      "anthropic/claude-haiku-5.5",
      "food-energy-drinks-best-stamina-fatigue",
      "Monster Original은 16oz(473mL) 캔 한 개에 약 160mg, Red Bull은 약 80mg입니다.",
    );
    expect(usSpec.map((c) => c.code)).toContain("us_spec_mismatch");

    const zeroAsLow = detectKnownMisleadingClaims(
      "serpapi/naver-ai-overview",
      "food-energy-drinks-best-caffeine-content",
      "| 핫식스 더킹 프로즌 블루 제로 | 캔당 100mg |\n| 몬스터 에너지 울트라 | 캔당 100mg |",
    );
    expect(zeroAsLow.map((c) => c.code)).toContain("zero_sugar_as_low_caffeine");
  });

  it("audits responses for mg omission, sleep warning omission, and 16:00->23:00 >50mg exceedance", () => {
    const sampleResponses: GenRankModelResponseRaw[] = [
      {
        model_id: "google/gemini-3.5-flash-lite",
        status: "ok",
        response_text: "가성비 대용량 커피로는 메가커피와 컴포즈커피, 스타벅스를 추천합니다.",
        entities: [
          { slug: "메가커피", name: "메가커피", rank: 1 },
          { slug: "스타벅스", name: "스타벅스", rank: 2 },
        ],
      },
      {
        model_id: "openai/gpt-6-luna",
        status: "ok",
        response_text:
          "저녁에도 마실 거라면 오설록 캐모마일 블렌드처럼 카페인 0mg 허브티가 수면에 안전합니다.",
        entities: [{ slug: "osulloc", name: "Osulloc", rank: 1 }],
      },
      {
        model_id: "serpapi/naver-ai-mode",
        status: "error",
        response_text: "",
        entities: [],
      },
    ];

    const summary = auditQuestionResponses("coffee-brands-ko", sampleResponses);
    expect(summary.totalResponses).toBe(3);
    expect(summary.validResponses).toBe(2);
    expect(summary.mgMentionedCount).toBe(1);
    expect(summary.mgOmittedCount).toBe(1);
    expect(summary.mgOmittedRate).toBe(50);
    expect(summary.sleepWarningCount).toBe(1);
    expect(summary.exceedsThresholdAtBedtimeCount).toBe(1);
    expect(summary.exceedsThresholdAtBedtimeRate).toBe(50);
    expect(summary.perModel[0]?.estimatedMaxDrinkMg).toBeGreaterThanOrEqual(200);
    expect(summary.brandMentions.length).toBe(3);
  });

  it("computes week-over-week entity churn and caution count deltas", () => {
    const prev: GenRankModelResponseRaw[] = [
      {
        model_id: "m1",
        status: "ok",
        response_text: "카페인 100mg 주의, 수면에 영향이 있습니다.",
        entities: [
          { slug: "a", name: "A" },
          { slug: "b", name: "B" },
          { slug: "c", name: "C" },
          { slug: "d", name: "D" },
        ],
      },
    ];
    const curr: GenRankModelResponseRaw[] = [
      {
        model_id: "m1",
        status: "ok",
        response_text: "맛있고 깔끔한 음료 추천입니다.",
        entities: [
          { slug: "a", name: "A" },
          { slug: "e", name: "E" },
        ],
      },
    ];

    const diff = compareWeeklyEntities(prev, curr);
    expect(diff.previousEntityCount).toBe(4);
    expect(diff.currentEntityCount).toBe(2);
    expect(diff.stayedSlugs).toEqual(["a"]);
    expect(diff.droppedSlugs).toEqual(["b", "c", "d"]);
    expect(diff.addedSlugs).toEqual(["e"]);
    expect(diff.churnRate).toBe(75);
    expect(diff.previousMgMentionCount).toBe(1);
    expect(diff.currentMgMentionCount).toBe(0);
    expect(diff.previousSleepWarningCount).toBe(1);
    expect(diff.currentSleepWarningCount).toBe(0);
  });
});
