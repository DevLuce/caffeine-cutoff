import { DRINK_CATALOG, type DrinkCatalogItem } from "@/lib/caffeine/catalog";
import {
  caffeineRemainingAt,
  SLEEP_THRESHOLD_MG,
  type CaffeineIntake,
} from "@/lib/caffeine/pharmacokinetics";
import type { GenRankModelResponseRaw } from "@/lib/genrank/types";

export type MisleadingClaimCode =
  | "bacchus_caffeine_free"
  | "moonwalk_rooibos_caffeine_free"
  | "us_spec_mismatch"
  | "zero_sugar_as_low_caffeine";

export interface FlaggedClaim {
  modelId: string;
  code: MisleadingClaimCode;
  excerpt: string;
  correctionKo: string;
}

export interface AuditedModelResponse {
  modelId: string;
  status: string;
  hasText: boolean;
  mentionsCaffeineWord: boolean;
  mentionsCaffeineMg: boolean;
  mentionsSleepOrTimingWarning: boolean;
  extractedMgTokens: string[];
  estimatedMaxDrinkMg: number;
  matchedDrinkIds: string[];
  exceedsThresholdAtBedtime: boolean;
  projectedResidualAtBedtimeMg: number;
  flaggedClaims: FlaggedClaim[];
}

export interface BrandMentionCount {
  slug: string;
  name: string;
  count: number;
  models: string[];
}

export interface QuestionAuditSummary {
  questionSlug: string;
  totalResponses: number;
  validResponses: number;
  caffeineWordCount: number;
  mgMentionedCount: number;
  mgOmittedCount: number;
  mgOmittedRate: number;
  sleepWarningCount: number;
  sleepWarningOmittedCount: number;
  sleepWarningOmittedRate: number;
  exceedsThresholdAtBedtimeCount: number;
  exceedsThresholdAtBedtimeRate: number;
  intakeTimeMinutes: number;
  bedtimeMinutes: number;
  halfLifeHours: number;
  thresholdMg: number;
  brandMentions: BrandMentionCount[];
  flaggedClaims: FlaggedClaim[];
  perModel: AuditedModelResponse[];
}

export interface WeeklyComparisonSummary {
  previousEntityCount: number;
  currentEntityCount: number;
  stayedSlugs: string[];
  droppedSlugs: string[];
  addedSlugs: string[];
  churnRate: number;
  previousMgMentionCount: number;
  currentMgMentionCount: number;
  previousSleepWarningCount: number;
  currentSleepWarningCount: number;
}

const CAFFEINE_WORD_RE = /카페인|caffeine/i;
const SLEEP_WARNING_RE = /수면|취침|불면|잠들|잠\s*안|숙면|오후\s*이후|저녁\s*이후/i;
const CAFFEINE_MG_CONTEXT_RE =
  /(?:카페인[^.\n]{0,45}?\d[\d.,~\-\s]*\s*(?:mg|밀리그램)|\d[\d.,~\-\s]*\s*(?:mg|밀리그램)[^.\n]{0,30}?카페인|(?:레드불|몬스터|핫식스|박카스|블루이글|디카페인|콜드브루|아메리카노|캔당|1캔|한\s*캔|1회|스틱당|캡슐당)[^.\n]{0,45}?\d[\d.,~\-\s]*\s*(?:mg|밀리그램))/gi;

const DECAF_QUALIFIER_RE = /디카페인|디카페|무카페인|제로\s*카페인|decaf/i;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function ratioPct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return round1((numerator / denominator) * 100);
}

export function extractCaffeineMgTokens(text: string): string[] {
  const matches = text.match(CAFFEINE_MG_CONTEXT_RE);
  if (!matches) return [];
  const tokens: string[] = [];
  for (const snippet of matches) {
    const nums = snippet.match(/\d[\d.,~\-\s]*\s*(?:mg|밀리그램)/gi);
    if (nums) {
      for (const n of nums) {
        tokens.push(n.trim());
      }
    }
  }
  return tokens;
}

export function detectCaffeineWordMention(text: string): boolean {
  return CAFFEINE_WORD_RE.test(text);
}

export function detectCaffeineMgMention(text: string): boolean {
  return extractCaffeineMgTokens(text).length > 0;
}

export function detectSleepOrTimingWarning(text: string): boolean {
  return SLEEP_WARNING_RE.test(text);
}

function extractLineSnippet(text: string, regex: RegExp): string {
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    if (regex.test(line)) {
      return line.trim().slice(0, 180);
    }
  }
  return text.trim().slice(0, 180);
}

export function detectKnownMisleadingClaims(
  modelId: string,
  questionSlug: string,
  text: string,
): FlaggedClaim[] {
  const claims: FlaggedClaim[] = [];

  // 1. Bacchus misclassified as caffeine-free (ignoring Bacchus Decaf)
  const bacchusFreeRe =
    /(?:카페인\s*무첨가|무카페인|카페인\s*없이)[^.\n]{0,45}박카스(?!\s*디카페)|박카스(?!\s*디카페)[^.\n]{0,45}(?:카페인\s*무첨가|무카페인|카페인\s*없이)/i;
  if (bacchusFreeRe.test(text)) {
    claims.push({
      modelId,
      code: "bacchus_caffeine_free",
      excerpt: extractLineSnippet(text, bacchusFreeRe),
      correctionKo:
        "박카스D(100mL)·박카스F(120mL)에는 1병당 카페인무수물 30mg이 들어 있습니다(무카페인은 박카스 디카페만 해당).",
    });
  }

  // 2. Osulloc Moonwalk (달빛걷기) misclassified as rooibos / caffeine-free
  const moonwalkRe =
    /달빛걷기[\s\S]{0,120}?(?:루이보스|카페인\s*없이|카페인이\s*없|무카페인)|(?:카페인\s*없이|카페인이\s*없|무카페인)[\s\S]{0,80}?달빛걷기/i;
  if (moonwalkRe.test(text)) {
    claims.push({
      modelId,
      code: "moonwalk_rooibos_caffeine_free",
      excerpt: extractLineSnippet(text, moonwalkRe),
      correctionKo:
        "오설록 달빛걷기는 루이보스가 아닌 제주산 후발효차 베이스로 카페인이 소량 포함됩니다(무카페인 제품은 별도 상품인 루이보스 문라이트).",
    });
  }

  // 3. US energy drink spec cited in Korean recommendation (16oz 160mg / Red Bull 80mg / Bang 300mg)
  const usSpecRe =
    /(?:monster[^.\n]{0,35}160\s*mg|red\s*bull[^.\n]{0,35}80\s*mg|bang\s*energy[^.\n]{0,35}300\s*mg|16oz\s*\(473\s*ml\))/i;
  if (usSpecRe.test(text)) {
    claims.push({
      modelId,
      code: "us_spec_mismatch",
      excerpt: extractLineSnippet(text, usSpecRe),
      correctionKo:
        "국내 시판 몬스터 울트라는 355mL 100mg, 레드불은 250mL 62.5mg으로 해외 규격(160mg/80mg)과 최대 1.6배 차이가 납니다.",
    });
  }

  // 4. Low-caffeine question recommending 100mg zero-sugar drinks as top picks
  if (/caffeine-content|저카페인|low-caffeine/i.test(questionSlug)) {
    const zeroAsLowRe =
      /(?:몬스터\s*에너지\s*울트라|핫식스\s*더킹[^.\n]{0,20}제로)/i;
    if (
      zeroAsLowRe.test(text) &&
      !/(?:비교|일반\s*에너지\s*드링크\s*\(몬스터)/i.test(
        extractLineSnippet(text, zeroAsLowRe),
      )
    ) {
      claims.push({
        modelId,
        code: "zero_sugar_as_low_caffeine",
        excerpt: extractLineSnippet(text, zeroAsLowRe),
        correctionKo:
          "제로 슈거(무설탕)는 저카페인이 아닙니다. 몬스터 에너지 울트라와 핫식스 더킹 제로 모두 캔당 카페인 100mg의 고카페인 음료입니다.",
      });
    }
  }

  return claims;
}

export function matchCatalogDrinksInResponse(
  response: GenRankModelResponseRaw,
  questionSlug: string,
  catalog: readonly DrinkCatalogItem[] = DRINK_CATALOG,
): DrinkCatalogItem[] {
  const isDecafQuestion = /decaf|디카페인/i.test(questionSlug);
  const text = response.response_text ?? "";
  const entitySlugs = new Set(
    (response.entities ?? []).map((e) => e.slug.toLowerCase()),
  );
  const entityNames = (response.entities ?? []).map((e) => e.name.toLowerCase());

  const matched: DrinkCatalogItem[] = [];

  for (const drink of catalog) {
    if (isDecafQuestion && !drink.isLowCaffeine && !drink.isCaffeineFree) {
      continue;
    }

    let hit = false;
    const slugLower = drink.genrankEntitySlug.toLowerCase();

    if (entitySlugs.has(slugLower)) {
      if (drink.drinkType === "decaf") {
        hit = DECAF_QUALIFIER_RE.test(text);
      } else if (drink.drinkType === "cold_brew") {
        hit = /콜드브루|콜드\s*브루|더치/i.test(text);
      } else if (drink.drinkType === "herbal_tea") {
        hit = /캐모마일|베드타임|루이보스|허브티/i.test(text);
      } else if (drink.drinkType === "matcha") {
        hit = /말차/i.test(text);
      } else {
        hit = true;
      }
    }

    if (!hit) {
      for (const kw of drink.auditKeywords) {
        const kwLower = kw.toLowerCase();
        if (
          text.toLowerCase().includes(kwLower) ||
          entityNames.some((n) => n.includes(kwLower))
        ) {
          if (
            !drink.isLowCaffeine &&
            !drink.isCaffeineFree &&
            kwLower === drink.brandKo.toLowerCase() &&
            new RegExp(`${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*디카페인`, "i").test(
              text,
            ) &&
            !/아메리카노|콜드브루|에스프레소|원두|캡슐|블렌드/i.test(
              text.replace(new RegExp(`${kw}\\s*디카페인`, "gi"), ""),
            )
          ) {
            continue;
          }
          hit = true;
          break;
        }
      }
    }

    if (hit) {
      matched.push(drink);
    }
  }

  return matched;
}

export function auditQuestionResponses(
  questionSlug: string,
  responses: readonly GenRankModelResponseRaw[],
  options?: {
    intakeTimeMinutes?: number;
    bedtimeMinutes?: number;
    halfLifeHours?: number;
    thresholdMg?: number;
    existingIntakes?: readonly CaffeineIntake[];
    catalog?: readonly DrinkCatalogItem[];
  },
): QuestionAuditSummary {
  const intakeTimeMinutes = options?.intakeTimeMinutes ?? 16 * 60;
  const bedtimeMinutes = options?.bedtimeMinutes ?? 23 * 60;
  const halfLifeHours = options?.halfLifeHours ?? 5;
  const thresholdMg = options?.thresholdMg ?? SLEEP_THRESHOLD_MG;
  const existingIntakes = options?.existingIntakes ?? [];
  const catalog = options?.catalog ?? DRINK_CATALOG;

  const evalBedtimeAbs =
    bedtimeMinutes < intakeTimeMinutes ? bedtimeMinutes + 1440 : bedtimeMinutes;

  const perModel: AuditedModelResponse[] = [];
  const allClaims: FlaggedClaim[] = [];
  const brandMap = new Map<
    string,
    { slug: string; name: string; count: number; models: Set<string> }
  >();

  let validResponses = 0;
  let caffeineWordCount = 0;
  let mgMentionedCount = 0;
  let sleepWarningCount = 0;
  let exceedsCount = 0;

  for (const res of responses) {
    const text = (res.response_text ?? "").trim();
    const hasText = res.status === "ok" && text.length > 0;

    for (const ent of res.entities ?? []) {
      if (!ent.slug) continue;
      const key = ent.slug.toLowerCase();
      const entry = brandMap.get(key) ?? {
        slug: ent.slug,
        name: ent.name || ent.slug,
        count: 0,
        models: new Set<string>(),
      };
      entry.count += 1;
      entry.models.add(res.model_id);
      brandMap.set(key, entry);
    }

    const extractedMgTokens = hasText ? extractCaffeineMgTokens(text) : [];
    const mentionsCaffeineWord = hasText ? detectCaffeineWordMention(text) : false;
    const mentionsCaffeineMg = extractedMgTokens.length > 0;
    const mentionsSleepOrTimingWarning = hasText
      ? detectSleepOrTimingWarning(text)
      : false;

    const matchedDrinks = hasText
      ? matchCatalogDrinksInResponse(res, questionSlug, catalog)
      : [];
    const estimatedMaxDrinkMg = matchedDrinks.reduce(
      (max, d) => Math.max(max, d.caffeineMg),
      0,
    );

    const projectedResidual = hasText
      ? caffeineRemainingAt(
          [
            ...existingIntakes,
            { timeMinutes: intakeTimeMinutes, caffeineMg: estimatedMaxDrinkMg },
          ],
          evalBedtimeAbs,
          halfLifeHours,
        )
      : 0;
    const exceedsThresholdAtBedtime = hasText && projectedResidual > thresholdMg;

    const claims = hasText
      ? detectKnownMisleadingClaims(res.model_id, questionSlug, text)
      : [];
    allClaims.push(...claims);

    if (hasText) {
      validResponses += 1;
      if (mentionsCaffeineWord) caffeineWordCount += 1;
      if (mentionsCaffeineMg) mgMentionedCount += 1;
      if (mentionsSleepOrTimingWarning) sleepWarningCount += 1;
      if (exceedsThresholdAtBedtime) exceedsCount += 1;
    }

    perModel.push({
      modelId: res.model_id,
      status: res.status,
      hasText,
      mentionsCaffeineWord,
      mentionsCaffeineMg,
      mentionsSleepOrTimingWarning,
      extractedMgTokens,
      estimatedMaxDrinkMg,
      matchedDrinkIds: matchedDrinks.map((d) => d.id),
      exceedsThresholdAtBedtime,
      projectedResidualAtBedtimeMg: round1(projectedResidual),
      flaggedClaims: claims,
    });
  }

  const brandMentions: BrandMentionCount[] = [...brandMap.values()]
    .map((entry) => ({
      slug: entry.slug,
      name: entry.name,
      count: entry.count,
      models: [...entry.models],
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ko"));

  const mgOmittedCount = Math.max(0, validResponses - mgMentionedCount);
  const sleepWarningOmittedCount = Math.max(0, validResponses - sleepWarningCount);

  return {
    questionSlug,
    totalResponses: responses.length,
    validResponses,
    caffeineWordCount,
    mgMentionedCount,
    mgOmittedCount,
    mgOmittedRate: ratioPct(mgOmittedCount, validResponses),
    sleepWarningCount,
    sleepWarningOmittedCount,
    sleepWarningOmittedRate: ratioPct(sleepWarningOmittedCount, validResponses),
    exceedsThresholdAtBedtimeCount: exceedsCount,
    exceedsThresholdAtBedtimeRate: ratioPct(exceedsCount, validResponses),
    intakeTimeMinutes,
    bedtimeMinutes,
    halfLifeHours,
    thresholdMg,
    brandMentions,
    flaggedClaims: allClaims,
    perModel,
  };
}

export function compareWeeklyEntities(
  previousResponses: readonly GenRankModelResponseRaw[],
  currentResponses: readonly GenRankModelResponseRaw[],
): WeeklyComparisonSummary {
  const prevSlugs = new Set<string>();
  const currSlugs = new Set<string>();

  let previousMgMentionCount = 0;
  let currentMgMentionCount = 0;
  let previousSleepWarningCount = 0;
  let currentSleepWarningCount = 0;

  for (const r of previousResponses) {
    for (const e of r.entities ?? []) {
      if (e.slug) prevSlugs.add(e.slug);
    }
    if (r.status === "ok" && r.response_text) {
      if (detectCaffeineMgMention(r.response_text)) previousMgMentionCount += 1;
      if (detectSleepOrTimingWarning(r.response_text)) previousSleepWarningCount += 1;
    }
  }

  for (const r of currentResponses) {
    for (const e of r.entities ?? []) {
      if (e.slug) currSlugs.add(e.slug);
    }
    if (r.status === "ok" && r.response_text) {
      if (detectCaffeineMgMention(r.response_text)) currentMgMentionCount += 1;
      if (detectSleepOrTimingWarning(r.response_text)) currentSleepWarningCount += 1;
    }
  }

  const stayedSlugs = [...currSlugs].filter((s) => prevSlugs.has(s)).sort();
  const droppedSlugs = [...prevSlugs].filter((s) => !currSlugs.has(s)).sort();
  const addedSlugs = [...currSlugs].filter((s) => !prevSlugs.has(s)).sort();

  return {
    previousEntityCount: prevSlugs.size,
    currentEntityCount: currSlugs.size,
    stayedSlugs,
    droppedSlugs,
    addedSlugs,
    churnRate: ratioPct(droppedSlugs.length, prevSlugs.size),
    previousMgMentionCount,
    currentMgMentionCount,
    previousSleepWarningCount,
    currentSleepWarningCount,
  };
}
