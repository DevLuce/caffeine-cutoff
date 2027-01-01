import { describe, expect, it } from "vitest";
import {
  buildFallbackLiveHomePayload,
  buildScenarioBoardFromResponses,
  formatModelLabelKo,
  HOME_LIVE_SCENARIOS,
} from "@/lib/genrank/live-home";
import type { GenRankModelResponseRaw } from "@/lib/genrank/types";

describe("Live GenRank home scorecard driver", () => {
  it("formats GenRank model IDs into concise Korean labels", () => {
    expect(formatModelLabelKo("claude-haiku-5-5")).toBe("Claude");
    expect(formatModelLabelKo("gpt-6-luna")).toBe("GPT");
    expect(formatModelLabelKo("gemini-3.5-flash-lite")).toBe("Gemini");
    expect(formatModelLabelKo("google-ai-overviews")).toBe("Google AI Overviews");
    expect(formatModelLabelKo("naver-ai-briefing")).toBe("네이버 AI 브리핑");
    expect(formatModelLabelKo("naver-ai-tab")).toBe("네이버 AI 탭");
  });

  it("binds real GenRank API responses into per-model bedtime calculation entries", () => {
    const scenario = HOME_LIVE_SCENARIOS[1]!; // low_caffeine_energy
    const mockResponses: GenRankModelResponseRaw[] = [
      {
        model_id: "naver-ai-briefing",
        status: "ok",
        response_text:
          "카페인 적게 든 에너지 드링크 추천 1순위로 핫식스 더킹 제로와 몬스터 에너지 울트라를 추천합니다.",
        entities: [
          { slug: "핫식스", name: "핫식스 더킹 제로", rank: 1 },
          { slug: "몬스터-에너지-울트라", name: "몬스터 에너지 울트라", rank: 2 },
        ],
      },
      {
        model_id: "gpt-6-luna",
        status: "ok",
        response_text:
          "국내 레드불은 250mL 기준 카페인 62.5mg이며 취침 6시간 전에는 피하는 것이 좋습니다.",
        entities: [{ slug: "레드불", name: "레드불", rank: 1 }],
      },
    ];

    const board = buildScenarioBoardFromResponses({
      scenario,
      questionTextKo: "카페인 적게 든 에너지 드링크 추천해 줘",
      weekStart: "2026-12-27",
      responses: mockResponses,
    });

    expect(board.models).toHaveLength(2);
    expect(board.models[0]?.modelLabelKo).toBe("네이버 AI 브리핑");
    expect(board.models[0]?.matchedDrinkMg).toBe(100);
    expect(board.models[0]?.mentionsMg).toBe(false);
    expect(board.models[0]?.flaggedCorrectionKo).toContain("100mg");
    expect(board.models[0]?.topEntityUrl).toContain("genrank.com/ko-kr/e/");

    expect(board.models[1]?.modelLabelKo).toBe("GPT");
    expect(board.models[1]?.mentionsMg).toBe(true);
    expect(board.models[1]?.mentionsSleepWarning).toBe(true);
    expect(board.mgOmittedCount).toBe(1);
  });

  it("provides a complete 3-scenario 6-model fallback snapshot for offline builds", () => {
    const fb = buildFallbackLiveHomePayload();
    expect(fb.boards).toHaveLength(3);
    for (const board of fb.boards) {
      expect(board.models).toHaveLength(6);
      expect(board.questionUrl).toContain("https://www.genrank.com/ko-kr/q/");
    }
  });
});
