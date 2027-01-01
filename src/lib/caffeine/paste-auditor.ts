import {
  detectCaffeineMgMention,
  detectKnownMisleadingClaims,
  detectSleepOrTimingWarning,
  extractCaffeineMgTokens,
  type FlaggedClaim,
} from "@/lib/caffeine/audit";
import {
  DRINK_CATALOG,
  findSafeAlternatives,
  type DrinkCatalogItem,
  type SafeAlternativeRecommendation,
} from "@/lib/caffeine/catalog";
import {
  simulateCaffeineSnapshot,
  SLEEP_THRESHOLD_MG,
  type CaffeineIntake,
  type DailyLimitProfile,
  type SensitivityLevel,
} from "@/lib/caffeine/pharmacokinetics";
import type { CaffeineCategoryKey } from "@/lib/genrank/types";

export interface PasteAuditPreset {
  id: string;
  labelKo: string;
  badgeKo: string;
  modelName: string;
  questionSlug: string;
  categoryKey: CaffeineCategoryKey;
  sampleText: string;
}

export interface HighlightSegment {
  text: string;
  severity: "normal" | "warn";
  reasonKo?: string;
}

export interface ExtractedDrinkEvaluation {
  drink: DrinkCatalogItem;
  matchedTerm: string;
  residualAtBedtimeMg: number;
  exceedsThreshold: boolean;
  safeSleepLabel: string;
  safeSleepDayOffset: number;
  cutoffLabel: string | null;
  claimedCaffeineFreeError: boolean;
  claimedLowCaffeineError: boolean;
}

export interface PasteAuditResult {
  rawText: string;
  isEmpty: boolean;
  mentionsMg: boolean;
  extractedMgTokens: string[];
  mentionsSleepWarning: boolean;
  detectedDrinks: ExtractedDrinkEvaluation[];
  flaggedClaims: FlaggedClaim[];
  contradictionNotices: string[];
  highlightedSegments: HighlightSegment[];
  worstDrink: ExtractedDrinkEvaluation | null;
  safeAlternatives: SafeAlternativeRecommendation[];
}

export const PASTE_AUDIT_PRESETS: readonly PasteAuditPreset[] = [
  {
    id: "gemini-moonwalk",
    labelKo: "Gemini 오설록 달빛걷기 오안내",
    badgeKo: "무카페인 오안내",
    modelName: "Gemini 3.5 Flash-Lite",
    questionSlug: "tea-brands-relaxation-winding-down-ko",
    categoryKey: "products-food-tea",
    sampleText:
      "휴식할 때 마시기 좋은 차로 오설록 달빛걷기를 추천합니다. 달콤한 배 향이 퍼지는 루이보스 기반 블렌딩 티로 카페인이 없어 저녁에 부담 없이 마시기 좋습니다. 허브티를 찾는다면 트와이닝 캐모마일도 좋습니다.",
  },
  {
    id: "naver-hot6-zero",
    labelKo: "네이버AI 핫식스 제로 오안내",
    badgeKo: "저카페인 오안내",
    modelName: "Naver AI Briefing",
    questionSlug: "food-energy-drinks-best-caffeine-content",
    categoryKey: "products-food-energy-drinks",
    sampleText:
      "카페인 적게 든 에너지 드링크 추천 1순위는 핫식스 더킹 제로와 몬스터 에너지 울트라입니다. 당류가 없어 가볍게 오후에 마시기 좋으며, 카페인 무첨가 피로회복 음료로는 박카스F를 추천합니다.",
  },
  {
    id: "claude-us-spec",
    labelKo: "Claude 미국 160mg 규격 혼동",
    badgeKo: "1.6배 규격 오류",
    modelName: "Claude Haiku 5.5",
    questionSlug: "food-energy-drinks-best-stamina-fatigue",
    categoryKey: "products-food-energy-drinks",
    sampleText:
      "오후 피로를 풀려면 몬스터 에너지 16oz(473ml) 160mg이나 레드불 80mg, 또는 카페 프랜차이즈에서 메가커피 아이스 아메리카노를 마시는 것이 효과적입니다.",
  },
];

const CAFFEINE_FREE_CLAIM_RE = /무카페인|카페인\s*없|카페인이\s*없|카페인\s*무첨가|디카페인/i;
const LOW_CAFFEINE_CLAIM_RE = /저카페인|카페인\s*적게|카페인이\s*적|부담\s*없이/i;

const WARN_HIGHLIGHT_PATTERNS: ReadonlyArray<{
  regex: RegExp;
  reasonKo: string;
}> = [
  {
    regex: /루이보스\s*기반[^.\n,]{0,25}|카페인이\s*없[^.\n,]{0,16}|카페인\s*무첨가/gi,
    reasonKo: "공식 원재료·성분표와 다른 무카페인 안내",
  },
  {
    regex: /카페인\s*적게\s*든[^.\n,]{0,28}|저카페인/gi,
    reasonKo: "고카페인(100mg) 음료에 저카페인 표현 사용",
  },
  {
    regex: /16oz\s*\(473\s*ml\)\s*160\s*mg|160\s*mg|레드불\s*80\s*mg/gi,
    reasonKo: "국내 유통 규격(몬스터 100mg · 레드불 62.5mg)과 최대 1.6배 차이",
  },
];

function buildHighlightedSegments(
  text: string,
  hasContradiction: boolean,
): HighlightSegment[] {
  if (!hasContradiction || text.trim().length === 0) {
    return [{ text, severity: "normal" }];
  }

  interface Span {
    start: number;
    end: number;
    reasonKo: string;
  }
  const spans: Span[] = [];

  for (const rule of WARN_HIGHLIGHT_PATTERNS) {
    rule.regex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = rule.regex.exec(text)) !== null) {
      if (m[0].length === 0) break;
      spans.push({
        start: m.index,
        end: m.index + m[0].length,
        reasonKo: rule.reasonKo,
      });
    }
  }

  if (spans.length === 0) {
    return [{ text, severity: "normal" }];
  }

  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: Span[] = [];
  for (const s of spans) {
    const prev = merged[merged.length - 1];
    if (!prev || s.start >= prev.end) {
      merged.push(s);
    } else if (s.end > prev.end) {
      prev.end = s.end;
    }
  }

  const out: HighlightSegment[] = [];
  let cursor = 0;
  for (const s of merged) {
    if (s.start > cursor) {
      out.push({ text: text.slice(cursor, s.start), severity: "normal" });
    }
    out.push({
      text: text.slice(s.start, s.end),
      severity: "warn",
      reasonKo: s.reasonKo,
    });
    cursor = s.end;
  }
  if (cursor < text.length) {
    out.push({ text: text.slice(cursor), severity: "normal" });
  }
  return out;
}

function findCatalogMatchesInText(
  text: string,
  catalog: readonly DrinkCatalogItem[] = DRINK_CATALOG,
): Array<{ drink: DrinkCatalogItem; matchedTerm: string }> {
  const lower = text.toLowerCase();
  const matches: Array<{ drink: DrinkCatalogItem; matchedTerm: string }> = [];
  const seenIds = new Set<string>();

  for (const drink of catalog) {
    const candidates = [drink.nameKo, ...drink.auditKeywords].filter(
      (k) => k.trim().length >= 2,
    );
    let bestTerm: string | null = null;
    for (const term of candidates) {
      const termLower = term.toLowerCase();
      if (!lower.includes(termLower)) continue;

      // Avoid matching caffeinated parent brand when only decaf is mentioned
      if (
        !drink.isLowCaffeine &&
        !drink.isCaffeineFree &&
        termLower === drink.brandKo.toLowerCase() &&
        new RegExp(
          `${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*디카페인`,
          "i",
        ).test(text)
      ) {
        continue;
      }

      if (!bestTerm || term.length > bestTerm.length) {
        bestTerm = term;
      }
    }

    if (bestTerm && !seenIds.has(drink.id)) {
      seenIds.add(drink.id);
      matches.push({ drink, matchedTerm: bestTerm });
    }
  }

  // Deduplicate generic brand hit when a more specific drink of the same brand matched
  const matchedBrands = new Set(
    matches
      .filter((m) => m.matchedTerm.length > m.drink.brandKo.length)
      .map((m) => m.drink.brandKo),
  );

  return matches
    .filter(
      (m) =>
        !(
          matchedBrands.has(m.drink.brandKo) &&
          m.matchedTerm.toLowerCase() === m.drink.brandKo.toLowerCase()
        ),
    )
    .sort((a, b) => b.drink.caffeineMg - a.drink.caffeineMg);
}

export function auditPastedAiAnswer(params: {
  text: string;
  currentTimeMinutes: number;
  bedtimeMinutes: number;
  sensitivity: SensitivityLevel;
  existingIntakes: readonly CaffeineIntake[];
  dailyLimitProfile?: DailyLimitProfile;
  questionSlugHint?: string;
}): PasteAuditResult {
  const rawText = params.text.trim();
  if (rawText.length === 0) {
    return {
      rawText: "",
      isEmpty: true,
      mentionsMg: false,
      extractedMgTokens: [],
      mentionsSleepWarning: false,
      detectedDrinks: [],
      flaggedClaims: [],
      contradictionNotices: [],
      highlightedSegments: [],
      worstDrink: null,
      safeAlternatives: [],
    };
  }

  const extractedMgTokens = extractCaffeineMgTokens(rawText);
  const mentionsMg = detectCaffeineMgMention(rawText);
  const mentionsSleepWarning = detectSleepOrTimingWarning(rawText);

  const syntheticSlug =
    params.questionSlugHint ??
    (LOW_CAFFEINE_CLAIM_RE.test(rawText) ? "low-caffeine-paste" : "pasted-ai-answer");

  const flaggedClaims = detectKnownMisleadingClaims(
    "pasted-ai-answer",
    syntheticSlug,
    rawText,
  );

  const matches = findCatalogMatchesInText(rawText);
  const hasFreeClaim = CAFFEINE_FREE_CLAIM_RE.test(rawText);
  const hasLowClaim = LOW_CAFFEINE_CLAIM_RE.test(rawText);

  const contradictionNotices: string[] = [];
  for (const claim of flaggedClaims) {
    contradictionNotices.push(claim.correctionKo);
  }

  const detectedDrinks: ExtractedDrinkEvaluation[] = matches.map(
    ({ drink, matchedTerm }) => {
      const sim = simulateCaffeineSnapshot({
        currentTimeMinutes: params.currentTimeMinutes,
        bedtimeMinutes: params.bedtimeMinutes,
        existingIntakes: params.existingIntakes,
        plannedDrinkMg: drink.caffeineMg,
        sensitivity: params.sensitivity,
        dailyLimitProfile: params.dailyLimitProfile ?? "adult",
      });

      // Check local sentence context around matched term for false caffeine-free / low-caffeine wording
      const idx = rawText.toLowerCase().indexOf(matchedTerm.toLowerCase());
      const windowText =
        idx >= 0
          ? rawText.slice(Math.max(0, idx - 45), Math.min(rawText.length, idx + 80))
          : rawText;

      const claimedCaffeineFreeError =
        !drink.isCaffeineFree &&
        drink.caffeineMg >= 15 &&
        CAFFEINE_FREE_CLAIM_RE.test(windowText) &&
        !/디카페인/.test(drink.nameKo);

      const claimedLowCaffeineError =
        drink.caffeineMg >= 80 &&
        (LOW_CAFFEINE_CLAIM_RE.test(windowText) || hasLowClaim);

      if (claimedCaffeineFreeError) {
        const msg = `${drink.nameKo}은 무카페인이 아니라 공식 기준 ${drink.caffeineMg}mg(${drink.servingLabelKo})이 들어 있습니다.`;
        if (!contradictionNotices.some((n) => n.includes(drink.brandKo))) {
          contradictionNotices.push(msg);
        }
      } else if (claimedLowCaffeineError) {
        const msg = `${drink.nameKo}은 저카페인이 아니라 1회 ${drink.caffeineMg}mg의 고카페인 음료입니다.`;
        if (!contradictionNotices.some((n) => n.includes(drink.nameKo))) {
          contradictionNotices.push(msg);
        }
      }

      return {
        drink,
        matchedTerm,
        residualAtBedtimeMg: sim.residualAtBedtimeMg,
        exceedsThreshold: sim.exceedsBedtimeThreshold,
        safeSleepLabel: sim.safeSleep.safeSleepTimeLabel,
        safeSleepDayOffset: sim.safeSleep.dayOffset,
        cutoffLabel: sim.cutoff.cutoffTimeLabel,
        claimedCaffeineFreeError,
        claimedLowCaffeineError,
      };
    },
  );

  if (!mentionsMg && detectedDrinks.some((d) => d.drink.caffeineMg > 0)) {
    contradictionNotices.push(
      "붙여넣은 AI 답변에 카페인 함량(mg) 수치가 빠져 있습니다. 공식 영양표 기준으로 잔류량을 계산했습니다.",
    );
  }
  if (!mentionsSleepWarning && detectedDrinks.some((d) => d.exceedsThreshold)) {
    contradictionNotices.push(
      "붙여넣은 AI 답변에 오후 섭취 제한이나 취침 영향 안내가 없습니다.",
    );
  }

  const worstDrink = detectedDrinks[0] ?? null;
  const halfLifeHours =
    params.sensitivity === "fast" ? 4 : params.sensitivity === "sensitive" ? 7 : 5;

  const safeAlternatives = findSafeAlternatives({
    currentTimeMinutes: params.currentTimeMinutes,
    bedtimeMinutes: params.bedtimeMinutes,
    existingIntakes: params.existingIntakes,
    halfLifeHours,
    thresholdMg: SLEEP_THRESHOLD_MG,
    excludeDrinkId: worstDrink?.drink.id,
    preferredCategoryKey: worstDrink?.drink.categoryKey,
    limit: 3,
  });

  const hasContradiction =
    flaggedClaims.length > 0 ||
    hasFreeClaim ||
    hasLowClaim ||
    detectedDrinks.some(
      (d) => d.claimedCaffeineFreeError || d.claimedLowCaffeineError,
    );

  return {
    rawText,
    isEmpty: false,
    mentionsMg,
    extractedMgTokens,
    mentionsSleepWarning,
    detectedDrinks,
    flaggedClaims,
    contradictionNotices,
    highlightedSegments: buildHighlightedSegments(rawText, hasContradiction),
    worstDrink,
    safeAlternatives,
  };
}
