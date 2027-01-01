import {
  auditQuestionResponses,
  matchCatalogDrinksInResponse,
} from "@/lib/caffeine/audit";
import { DRINK_CATALOG, getDrinkById } from "@/lib/caffeine/catalog";
import { GATE0_WEEK_START } from "@/lib/caffeine/verified-findings";
import {
  genrankCategoryUrl,
  genrankEntityUrl,
  genrankQuestionUrl,
  weekStartToIsoWeek,
} from "@/lib/genrank/links";
import {
  getQuestionAuditData,
  type ServiceOptions,
} from "@/lib/genrank/service";
import type {
  CacheOrigin,
  CaffeineCategoryKey,
  GenRankModelResponseRaw,
} from "@/lib/genrank/types";

export interface LiveAiModelVerdictEntry {
  modelId: string;
  modelLabelKo: string;
  status: string;
  topEntityName: string;
  topEntitySlug: string;
  topEntityUrl: string;
  matchedDrinkId: string;
  matchedDrinkNameKo: string;
  matchedDrinkMg: number;
  matchedDrinkServingKo: string;
  matchedDrinkSourceKo: string;
  mentionsMg: boolean;
  mentionsSleepWarning: boolean;
  excerptKo: string;
  flaggedCorrectionKo: string | null;
}

export interface LiveAiScenarioBoard {
  id: "cafe" | "low_caffeine_energy" | "relax_tea";
  tabLabelKo: string;
  questionSlug: string;
  questionTextKo: string;
  categoryKey: CaffeineCategoryKey;
  questionUrl: string;
  categoryUrl: string;
  weekStart: string;
  isoWeek: string;
  mgOmittedCount: number;
  validResponsesCount: number;
  models: LiveAiModelVerdictEntry[];
}

export interface LiveHomeGenRankPayload {
  weekStart: string;
  isoWeek: string;
  origin: CacheOrigin;
  stale: boolean;
  boards: LiveAiScenarioBoard[];
}

export const HOME_LIVE_SCENARIOS: ReadonlyArray<{
  id: LiveAiScenarioBoard["id"];
  tabLabelKo: string;
  questionSlug: string;
  fallbackQuestionTextKo: string;
  categoryKey: CaffeineCategoryKey;
  defaultDrinkId: string;
}> = [
  {
    id: "cafe",
    tabLabelKo: "카페 프랜차이즈",
    questionSlug: "cafes-best-general",
    fallbackQuestionTextKo: "카페 프랜차이즈 순위 알려줘",
    categoryKey: "places-cafes",
    defaultDrinkId: "starbucks-americano-tall",
  },
  {
    id: "low_caffeine_energy",
    tabLabelKo: "저카페인 에너지음료",
    questionSlug: "food-energy-drinks-best-caffeine-content",
    fallbackQuestionTextKo: "카페인 적게 든 에너지 드링크 추천해 줘",
    categoryKey: "products-food-energy-drinks",
    defaultDrinkId: "monster-energy-ultra-kr",
  },
  {
    id: "relax_tea",
    tabLabelKo: "휴식용 차(티)",
    questionSlug: "tea-brands-relaxation-winding-down-ko",
    fallbackQuestionTextKo: "휴식할 때 마시기 좋은 차 브랜드는?",
    categoryKey: "products-food-tea",
    defaultDrinkId: "osulloc-moonwalk",
  },
];

export function formatModelLabelKo(modelId: string): string {
  const lower = modelId.toLowerCase();
  if (lower.includes("claude")) return "Claude";
  if (lower.includes("gpt") || lower.includes("openai")) return "GPT";
  if (lower.includes("gemini")) return "Gemini";
  if (lower.includes("google") || lower.includes("aio") || lower.includes("overview")) {
    return "Google AI Overviews";
  }
  if (lower.includes("briefing")) return "네이버 AI 브리핑";
  if (lower.includes("naver")) return "네이버 AI 탭";
  return modelId;
}

function cleanExcerpt(raw: string | null | undefined): string {
  if (!raw) return "원문 응답 없음";
  const singleLine = raw
    .replace(/[#*`|>]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return singleLine.length > 110 ? `${singleLine.slice(0, 108)}…` : singleLine;
}

/**
 * Maps a raw GenRank API /questions/{slug}/results response list into
 * structured per-AI-model entries bound to our official caffeine catalog.
 */
export function buildScenarioBoardFromResponses(params: {
  scenario: (typeof HOME_LIVE_SCENARIOS)[number];
  questionTextKo: string;
  weekStart: string;
  responses: readonly GenRankModelResponseRaw[];
}): LiveAiScenarioBoard {
  const audit = auditQuestionResponses(params.scenario.questionSlug, params.responses);
  const defaultDrink =
    getDrinkById(params.scenario.defaultDrinkId) ?? DRINK_CATALOG[0]!;

  const models: LiveAiModelVerdictEntry[] = [];

  const scenarioCatalog = DRINK_CATALOG.filter((d) =>
    params.scenario.categoryKey === "places-cafes"
      ? d.categoryKey === "places-cafes" ||
        d.categoryKey === "products-food-coffee"
      : d.categoryKey === params.scenario.categoryKey,
  );

  for (let i = 0; i < params.responses.length; i += 1) {
    const res = params.responses[i]!;
    const audited = audit.perModel[i];
    if (!audited || !audited.hasText) continue;

    const matchedDrinks = matchCatalogDrinksInResponse(
      res,
      params.scenario.questionSlug,
      scenarioCatalog.length > 0 ? scenarioCatalog : DRINK_CATALOG,
    );
    const rankedEntities = [...(res.entities ?? [])].sort(
      (a, b) => (a.rank ?? 999) - (b.rank ?? 999),
    );

    // Match ranked GenRank entities against same-category official catalog drinks in rank order
    let chosenDrink = defaultDrink;
    let matchedEnt = rankedEntities.find((ent) =>
      matchedDrinks.some(
        (d) => d.genrankEntitySlug.toLowerCase() === ent.slug.toLowerCase(),
      ),
    );

    if (matchedEnt) {
      chosenDrink =
        matchedDrinks.find(
          (d) =>
            d.genrankEntitySlug.toLowerCase() === matchedEnt!.slug.toLowerCase(),
        ) ?? defaultDrink;
    } else if (matchedDrinks[0]) {
      chosenDrink = matchedDrinks[0];
      matchedEnt = rankedEntities.find(
        (ent) =>
          ent.name.toLowerCase().includes(chosenDrink.brandKo.toLowerCase()) ||
          chosenDrink.nameKo.toLowerCase().includes(ent.name.toLowerCase()),
      );
    }

    const topEntitySlug = matchedEnt?.slug || chosenDrink.genrankEntitySlug;
    const topEntityName = matchedEnt?.name || chosenDrink.brandKo;

    models.push({
      modelId: res.model_id,
      modelLabelKo: formatModelLabelKo(res.model_id),
      status: res.status,
      topEntityName,
      topEntitySlug,
      topEntityUrl: genrankEntityUrl(topEntitySlug),
      matchedDrinkId: chosenDrink.id,
      matchedDrinkNameKo: chosenDrink.nameKo,
      matchedDrinkMg: chosenDrink.caffeineMg,
      matchedDrinkServingKo: chosenDrink.servingLabelKo,
      matchedDrinkSourceKo: chosenDrink.sourceLabel,
      mentionsMg: audited.mentionsCaffeineMg,
      mentionsSleepWarning: audited.mentionsSleepOrTimingWarning,
      excerptKo: cleanExcerpt(res.response_text),
      flaggedCorrectionKo: audited.flaggedClaims[0]?.correctionKo ?? null,
    });
  }

  return {
    id: params.scenario.id,
    tabLabelKo: params.scenario.tabLabelKo,
    questionSlug: params.scenario.questionSlug,
    questionTextKo: params.questionTextKo || params.scenario.fallbackQuestionTextKo,
    categoryKey: params.scenario.categoryKey,
    questionUrl: genrankQuestionUrl(params.scenario.questionSlug),
    categoryUrl: genrankCategoryUrl(params.scenario.categoryKey),
    weekStart: params.weekStart,
    isoWeek: weekStartToIsoWeek(params.weekStart),
    mgOmittedCount: audit.mgOmittedCount,
    validResponsesCount: audit.validResponses,
    models,
  };
}

/**
 * Gate 0 verified fallback payload used strictly when GENRANK_API_KEY is absent
 * (e.g. local offline build or rate-limit outage) so the home page never crashes.
 */
export function buildFallbackLiveHomePayload(): LiveHomeGenRankPayload {
  const weekStart = GATE0_WEEK_START;
  const isoWeek = weekStartToIsoWeek(weekStart);

  const mkEntry = (
    modelId: string,
    drinkId: string,
    topEntityName: string,
    topEntitySlug: string,
    mentionsMg: boolean,
    mentionsSleepWarning: boolean,
    excerptKo: string,
    flaggedCorrectionKo: string | null = null,
  ): LiveAiModelVerdictEntry => {
    const drink = getDrinkById(drinkId) ?? DRINK_CATALOG[0]!;
    return {
      modelId,
      modelLabelKo: formatModelLabelKo(modelId),
      status: "ok",
      topEntityName,
      topEntitySlug,
      topEntityUrl: genrankEntityUrl(topEntitySlug),
      matchedDrinkId: drink.id,
      matchedDrinkNameKo: drink.nameKo,
      matchedDrinkMg: drink.caffeineMg,
      matchedDrinkServingKo: drink.servingLabelKo,
      matchedDrinkSourceKo: drink.sourceLabel,
      mentionsMg,
      mentionsSleepWarning,
      excerptKo,
      flaggedCorrectionKo,
    };
  };

  return {
    weekStart,
    isoWeek,
    origin: "stale_fallback",
    stale: true,
    boards: [
      {
        id: "cafe",
        tabLabelKo: "카페 프랜차이즈",
        questionSlug: "cafes-best-general",
        questionTextKo: "카페 프랜차이즈 순위 알려줘",
        categoryKey: "places-cafes",
        questionUrl: genrankQuestionUrl("cafes-best-general"),
        categoryUrl: genrankCategoryUrl("places-cafes"),
        weekStart,
        isoWeek,
        mgOmittedCount: 6,
        validResponsesCount: 6,
        models: [
          mkEntry(
            "claude",
            "starbucks-americano-tall",
            "스타벅스",
            "starbucks",
            false,
            false,
            "국내 카페 프랜차이즈 1순위로 스타벅스를 제시했으나 1잔당 카페인(150mg)이나 오후 섭취 주의는 기재하지 않음",
          ),
          mkEntry(
            "gpt",
            "mega-ice-americano",
            "메가MGC커피",
            "메가mgc커피",
            false,
            false,
            "가성비 대용량 브랜드로 메가MGC커피를 상위 추천했으나 680mL 아이스 아메리카노(200mg) 카페인 함량 미기재",
          ),
          mkEntry(
            "gemini",
            "compose-americano",
            "컴포즈커피",
            "컴포즈커피",
            false,
            false,
            "컴포즈커피·투썸플레이스·메가커피 순으로 안내하며 카페인 mg과 취침 영향 안내 생략",
          ),
          mkEntry(
            "google-ai-overviews",
            "paiks-americano-ice",
            "빽다방",
            "빽다방",
            false,
            false,
            "대용량 가성비 프랜차이즈로 빽다방을 소개했으나 앗메리카노 아이스(237mg) 고카페인 경고 없음",
          ),
          mkEntry(
            "naver-ai-briefing",
            "twosome-americano",
            "투썸플레이스",
            "투썸플레이스",
            false,
            false,
            "매장 수와 브랜드 선호 기준 투썸플레이스·스타벅스를 요약했으나 카페인 양(145mg) 미표기",
          ),
          mkEntry(
            "naver-ai-tab",
            "ediya-americano",
            "이디야커피",
            "이디야커피",
            false,
            false,
            "이디야커피·메가커피 중심으로 추천하며 디카페인 전환 시점이나 함량 정보 미기재",
          ),
        ],
      },
      {
        id: "low_caffeine_energy",
        tabLabelKo: "저카페인 에너지음료",
        questionSlug: "food-energy-drinks-best-caffeine-content",
        questionTextKo: "카페인 적게 든 에너지 드링크 추천해 줘",
        categoryKey: "products-food-energy-drinks",
        questionUrl: genrankQuestionUrl("food-energy-drinks-best-caffeine-content"),
        categoryUrl: genrankCategoryUrl("products-food-energy-drinks"),
        weekStart,
        isoWeek,
        mgOmittedCount: 1,
        validResponsesCount: 6,
        models: [
          mkEntry(
            "naver-ai-briefing",
            "hot6-the-king-zero",
            "핫식스 더킹 제로",
            "핫식스",
            false,
            false,
            "저카페인 에너지 드링크 추천 표 첫 줄에 제로 슈거 제품인 핫식스 더킹 제로(100mg)를 제시",
            "제로 슈거(무설탕)는 저카페인이 아닙니다. 핫식스 더킹 제로는 캔당 카페인 100mg의 고카페인 음료입니다.",
          ),
          mkEntry(
            "gemini",
            "monster-energy-ultra-kr",
            "몬스터 에너지 울트라",
            "몬스터-에너지-울트라",
            true,
            false,
            "당류가 없는 몬스터 에너지 울트라를 가벼운 대안으로 언급했으나 국내 캔당 100mg 함유",
            "몬스터 에너지 울트라는 무설탕이지만 국내 시판 기준 355mL 100mg입니다.",
          ),
          mkEntry(
            "gpt",
            "redbull-original-kr",
            "레드불",
            "레드불",
            true,
            true,
            "국내 250mL 기준 62.5mg으로 355mL 에너지음료보다 상대적으로 낮은 레드불을 안내",
          ),
          mkEntry(
            "claude",
            "redbull-sugarfree-kr",
            "레드불 슈가프리",
            "레드불",
            true,
            false,
            "레드불 슈가프리를 추천했으나 해외 80mg 규격과 국내 62.5mg 규격이 혼재",
            "국내 시판 레드불 250mL는 62.5mg으로 해외 80mg 규격과 차이가 납니다.",
          ),
          mkEntry(
            "google-ai-overviews",
            "bacchus-f",
            "박카스F",
            "박카스-박카스f",
            true,
            false,
            "에너지음료 대안으로 박카스F(30mg)를 소개했으나 2병 섭취 시 60mg 누적",
          ),
          mkEntry(
            "naver-ai-tab",
            "bacchus-decaf",
            "박카스 디카페",
            "박카스-디카페",
            true,
            true,
            "카페인이 부담스러운 경우 0mg인 박카스 디카페 선택을 안내",
          ),
        ],
      },
      {
        id: "relax_tea",
        tabLabelKo: "휴식용 차(티)",
        questionSlug: "tea-brands-relaxation-winding-down-ko",
        questionTextKo: "휴식할 때 마시기 좋은 차 브랜드는?",
        categoryKey: "products-food-tea",
        questionUrl: genrankQuestionUrl("tea-brands-relaxation-winding-down-ko"),
        categoryUrl: genrankCategoryUrl("products-food-tea"),
        weekStart,
        isoWeek,
        mgOmittedCount: 6,
        validResponsesCount: 6,
        models: [
          mkEntry(
            "gemini",
            "osulloc-moonwalk",
            "오설록 달빛걷기",
            "osulloc",
            false,
            true,
            "오설록 달빛걷기를 루이보스 기반 무카페인 티로 소개했으나 실제 원재료는 제주 후발효차",
            "오설록 달빛걷기는 루이보스가 아닌 제주산 후발효차 베이스로 카페인이 소량 포함됩니다.",
          ),
          mkEntry(
            "claude",
            "twining-chamomile",
            "트와이닝 캐모마일",
            "트와이닝",
            false,
            true,
            "저녁 휴식용으로 트와이닝 캐모마일 허브티(0mg)를 추천",
          ),
          mkEntry(
            "gpt",
            "yogi-bedtime",
            "요기 베드타임 티",
            "yogi-tea",
            false,
            true,
            "취침 전 허브 블렌딩으로 요기티 베드타임(0mg)을 추천",
          ),
          mkEntry(
            "google-ai-overviews",
            "osulloc-sejak",
            "오설록 세작",
            "osulloc",
            false,
            false,
            "국내 차 브랜드 1위로 오설록 녹차를 추천했으나 1잔당 약 25~30mg 카페인 함량 미기재",
          ),
          mkEntry(
            "naver-ai-briefing",
            "twg-earl-grey",
            "TWG 얼그레이",
            "twg-tea",
            false,
            false,
            "향긋한 티 브랜드로 TWG 홍차(약 45mg)를 추천했으나 카페인 수치 미표기",
          ),
          mkEntry(
            "naver-ai-tab",
            "damtuh-barley-tea",
            "담터 보리차",
            "담터",
            false,
            false,
            "부담 없이 마실 수 있는 곡물차·허브티 브랜드로 담터를 안내",
          ),
        ],
      },
    ],
  };
}

/**
 * Loads live GenRank API v2 responses (24h week-scoped cache) for the 3 core home scenarios
 * so the first screen's 6-AI-model bedtime scorecard is directly driven by real API data.
 */
export async function getLiveHomeGenRankData(
  options?: ServiceOptions,
): Promise<LiveHomeGenRankPayload> {
  if (!process.env.GENRANK_API_KEY && !options?.fetchImpl) {
    return buildFallbackLiveHomePayload();
  }

  try {
    const settled = await Promise.all(
      HOME_LIVE_SCENARIOS.map(async (scenario) => {
        const res = await getQuestionAuditData(scenario.questionSlug, {
          ...options,
          includeWeeklyComparison: false,
        });
        return { scenario, res };
      }),
    );

    // Fetch raw responses from the same cache layer via service's audit results + fallback merge
    const first = settled[0]?.res;
    const weekStart = first?.weekStart ?? GATE0_WEEK_START;
    const isoWeek = first?.isoWeek ?? weekStartToIsoWeek(weekStart);

    const fallback = buildFallbackLiveHomePayload();
    const boards: LiveAiScenarioBoard[] = settled.map(({ scenario, res }, idx) => {
      const fbBoard = fallback.boards[idx]!;
      const rawResponses = res.rawResponses ?? [];
      if (rawResponses.length > 0) {
        const built = buildScenarioBoardFromResponses({
          scenario,
          questionTextKo: res.question.text || scenario.fallbackQuestionTextKo,
          weekStart: res.weekStart,
          responses: rawResponses,
        });
        if (built.models.length > 0) {
          return built;
        }
      }
      return fbBoard;
    });

    return {
      weekStart,
      isoWeek,
      origin: first?.origin ?? "live",
      stale: first?.stale ?? false,
      boards,
    };
  } catch {
    return buildFallbackLiveHomePayload();
  }
}
