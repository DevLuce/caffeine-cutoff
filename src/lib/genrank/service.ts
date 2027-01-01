import {
  auditQuestionResponses,
  compareWeeklyEntities,
  type QuestionAuditSummary,
  type WeeklyComparisonSummary,
} from "@/lib/caffeine/audit";
import {
  DRINK_CATALOG,
  getDrinkById,
  type DrinkCatalogItem,
} from "@/lib/caffeine/catalog";
import {
  buildWeekScopedKey,
  DATA_TTL_SECONDS,
  defaultGenRankCache,
  RUNS_TTL_SECONDS,
  type GenRankCacheStore,
} from "@/lib/genrank/cache";
import {
  fetchCategories,
  fetchCategoryQuestions,
  fetchCategoryRankings,
  fetchNationalRuns,
  fetchQuestionResults,
  type GenRankRequestOptions,
} from "@/lib/genrank/client";
import {
  genrankCategoryUrl,
  genrankEntityUrl,
  genrankQuestionUrl,
  genrankSourcesUrl,
  genrankWeekCategoryUrl,
  weekStartToIsoWeek,
} from "@/lib/genrank/links";
import {
  CAFFEINE_CATEGORY_KEYS,
  CORE_AUDIT_QUESTIONS,
  type CacheOrigin,
  type CaffeineCategoryKey,
  type GenRankCategoryRaw,
  type GenRankModelResponseRaw,
  type GenRankQuestionRaw,
  type GenRankRankingItemRaw,
  type GenRankRunRaw,
  type QuotaSnapshot,
} from "@/lib/genrank/types";

export interface ServiceOptions {
  cache?: GenRankCacheStore;
  fetchImpl?: typeof fetch;
  forceRefresh?: boolean;
}

export interface CompletedWeeksSummary {
  latestWeek: string;
  latestIsoWeek: string;
  previousWeek: string | null;
  compareWeek: string | null;
  completedWeeks: string[];
  origin: CacheOrigin;
  stale: boolean;
  quota: Partial<QuotaSnapshot>;
}

export interface CategoryOverviewItem {
  key: CaffeineCategoryKey;
  nameKo: string;
  nameEn: string;
  questionsCount: number;
  brandsCount: number;
  categoryUrl: string;
  weekCategoryUrl: string;
}

export interface DrinkDetailData {
  drink: DrinkCatalogItem;
  weekStart: string;
  isoWeek: string;
  ranking: GenRankRankingItemRaw | null;
  categoryUrl: string;
  weekCategoryUrl: string;
  entityUrl: string;
  sourcesUrl: string;
  origin: CacheOrigin;
  stale: boolean;
}

export interface QuestionAuditPageData {
  question: GenRankQuestionRaw;
  categoryKey: CaffeineCategoryKey | null;
  weekStart: string;
  isoWeek: string;
  compareWeek: string | null;
  questionUrl: string;
  categoryUrl: string | null;
  weekCategoryUrl: string | null;
  sourcesUrl: string;
  audit: QuestionAuditSummary;
  weeklyComparison: WeeklyComparisonSummary | null;
  entityLinks: Record<string, string>;
  rawResponses?: GenRankModelResponseRaw[];
  origin: CacheOrigin;
  stale: boolean;
}

export interface WeeklyChangeHighlight {
  categoryKey: CaffeineCategoryKey;
  questionSlug: string;
  questionText: string;
  questionUrl: string;
  latestWeek: string;
  compareWeek: string;
  comparison: WeeklyComparisonSummary;
}

/**
 * Selects valid completed national weekly runs, filtering out failed or partial runs
 * (Gate 0 observed failed runs with questions_total=3 and partial runs with questions_total=500).
 */
export function selectCompletedWeeklyRuns(runs: readonly GenRankRunRaw[]): GenRankRunRaw[] {
  const completed = runs.filter(
    (r) => r.status === "completed" && typeof r.week_start === "string" && r.week_start.length > 0,
  );
  if (completed.length === 0) return [];

  const maxQuestions = completed.reduce(
    (max, r) => Math.max(max, r.questions_total ?? 0),
    0,
  );
  const fullThreshold = maxQuestions >= 1000 ? 1000 : 0;

  const byWeek = new Map<string, GenRankRunRaw>();
  for (const run of completed) {
    if ((run.questions_total ?? 0) < fullThreshold) continue;
    const prev = byWeek.get(run.week_start);
    if (!prev || (run.questions_total ?? 0) > (prev.questions_total ?? 0)) {
      byWeek.set(run.week_start, run);
    }
  }

  return [...byWeek.values()].sort((a, b) =>
    b.week_start.localeCompare(a.week_start),
  );
}

function buildReqOpts(
  ttlSeconds: number,
  tags: string[],
  options?: ServiceOptions,
  etag?: string | null,
): GenRankRequestOptions {
  return {
    etag,
    revalidateSeconds: ttlSeconds,
    cacheTags: tags,
    ...(options?.fetchImpl ? { fetchImpl: options.fetchImpl } : {}),
  };
}

export async function getLatestCompletedWeeks(
  options?: ServiceOptions,
): Promise<CompletedWeeksSummary> {
  const cache = options?.cache ?? defaultGenRankCache;
  const payload = await cache.getWithCache({
    cacheKey: "runs:national:ko:w8",
    ttlSeconds: RUNS_TTL_SECONDS,
    forceRefresh: options?.forceRefresh,
    fetcher: (etag) =>
      fetchNationalRuns(
        8,
        buildReqOpts(RUNS_TTL_SECONDS, ["genrank-runs"], options, etag),
      ),
  });

  const ordered = selectCompletedWeeklyRuns(payload.data.runs ?? []);
  const latestWeek = ordered[0]?.week_start;
  if (!latestWeek) {
    throw new Error("완료된 전국 주간 GenRank 회차를 찾을 수 없습니다.");
  }

  const completedWeeks = ordered.map((r) => r.week_start);
  const previousWeek = completedWeeks[1] ?? null;
  const compareWeek = completedWeeks[2] ?? previousWeek;

  return {
    latestWeek,
    latestIsoWeek: weekStartToIsoWeek(latestWeek),
    previousWeek,
    compareWeek,
    completedWeeks,
    origin: payload.origin,
    stale: payload.stale,
    quota: payload.quota,
  };
}

export async function getCaffeineCategoriesOverview(
  options?: ServiceOptions,
): Promise<{
  weeks: CompletedWeeksSummary;
  categories: CategoryOverviewItem[];
  sourcesUrl: string;
}> {
  const cache = options?.cache ?? defaultGenRankCache;
  const weeks = await getLatestCompletedWeeks(options);

  const catsPayload = await cache.getWithCache({
    cacheKey: buildWeekScopedKey("categories", "ko", weeks.latestWeek),
    ttlSeconds: DATA_TTL_SECONDS,
    forceRefresh: options?.forceRefresh,
    fetcher: (etag) =>
      fetchCategories(
        buildReqOpts(
          DATA_TTL_SECONDS,
          ["genrank-categories", `week-${weeks.latestWeek}`],
          options,
          etag,
        ),
      ),
  });

  const catMap = new Map<string, GenRankCategoryRaw>();
  for (const c of catsPayload.data.categories ?? []) {
    catMap.set(c.key, c);
  }

  const categories: CategoryOverviewItem[] = CAFFEINE_CATEGORY_KEYS.map((key) => {
    const raw = catMap.get(key);
    return {
      key,
      nameKo: raw?.name_ko ?? key,
      nameEn: raw?.name_en ?? key,
      questionsCount: raw?.questions ?? 0,
      brandsCount: raw?.brands ?? 0,
      categoryUrl: genrankCategoryUrl(key),
      weekCategoryUrl: genrankWeekCategoryUrl(weeks.latestWeek, key),
    };
  });

  return {
    weeks,
    categories,
    sourcesUrl: genrankSourcesUrl(),
  };
}

export async function getCategoryQuestionsCached(
  categoryKey: CaffeineCategoryKey,
  weekStart?: string,
  options?: ServiceOptions,
) {
  const cache = options?.cache ?? defaultGenRankCache;
  const resolvedWeek = weekStart ?? (await getLatestCompletedWeeks(options)).latestWeek;

  return cache.getWithCache({
    cacheKey: buildWeekScopedKey("category-questions", categoryKey, resolvedWeek),
    ttlSeconds: DATA_TTL_SECONDS,
    forceRefresh: options?.forceRefresh,
    fetcher: (etag) =>
      fetchCategoryQuestions(
        categoryKey,
        buildReqOpts(
          DATA_TTL_SECONDS,
          ["genrank-questions", `cat-${categoryKey}`, `week-${resolvedWeek}`],
          options,
          etag,
        ),
      ),
  });
}

export async function getCategoryRankingsCached(
  categoryKey: CaffeineCategoryKey,
  weekStart?: string,
  options?: ServiceOptions,
) {
  const cache = options?.cache ?? defaultGenRankCache;
  const resolvedWeek = weekStart ?? (await getLatestCompletedWeeks(options)).latestWeek;

  return cache.getWithCache({
    cacheKey: buildWeekScopedKey("category-rankings", categoryKey, resolvedWeek),
    ttlSeconds: DATA_TTL_SECONDS,
    forceRefresh: options?.forceRefresh,
    fetcher: (etag) =>
      fetchCategoryRankings(
        categoryKey,
        resolvedWeek,
        buildReqOpts(
          DATA_TTL_SECONDS,
          ["genrank-rankings", `cat-${categoryKey}`, `week-${resolvedWeek}`],
          options,
          etag,
        ),
      ),
  });
}

export async function getDrinkDetailData(
  drinkId: string,
  options?: ServiceOptions,
): Promise<DrinkDetailData | null> {
  const drink = getDrinkById(drinkId);
  if (!drink) return null;

  const weeks = await getLatestCompletedWeeks(options);
  const rankingsPayload = await getCategoryRankingsCached(
    drink.categoryKey,
    weeks.latestWeek,
    options,
  );

  const targetSlug = drink.genrankEntitySlug.toLowerCase();
  const ranking =
    (rankingsPayload.data.rankings ?? []).find(
      (item) => item.slug.toLowerCase() === targetSlug,
    ) ?? null;

  return {
    drink,
    weekStart: rankingsPayload.data.week_start || weeks.latestWeek,
    isoWeek: weekStartToIsoWeek(rankingsPayload.data.week_start || weeks.latestWeek),
    ranking,
    categoryUrl: genrankCategoryUrl(drink.categoryKey),
    weekCategoryUrl: genrankWeekCategoryUrl(weeks.latestWeek, drink.categoryKey),
    entityUrl: genrankEntityUrl(drink.genrankEntitySlug),
    sourcesUrl: genrankSourcesUrl(),
    origin: rankingsPayload.origin,
    stale: rankingsPayload.stale,
  };
}

export async function getQuestionAuditData(
  questionSlug: string,
  options?: ServiceOptions & { includeWeeklyComparison?: boolean },
): Promise<QuestionAuditPageData> {
  const cache = options?.cache ?? defaultGenRankCache;
  const weeks = await getLatestCompletedWeeks(options);

  const latestPayload = await cache.getWithCache({
    cacheKey: buildWeekScopedKey("question-results", questionSlug, weeks.latestWeek),
    ttlSeconds: DATA_TTL_SECONDS,
    forceRefresh: options?.forceRefresh,
    fetcher: (etag) =>
      fetchQuestionResults(
        questionSlug,
        weeks.latestWeek,
        buildReqOpts(
          DATA_TTL_SECONDS,
          ["genrank-results", `q-${questionSlug}`, `week-${weeks.latestWeek}`],
          options,
          etag,
        ),
      ),
  });

  const audit = auditQuestionResponses(questionSlug, latestPayload.data.responses ?? []);
  const knownMeta = CORE_AUDIT_QUESTIONS.find((q) => q.slug === questionSlug);
  const categoryKey = knownMeta?.categoryKey ?? null;

  let weeklyComparison: WeeklyComparisonSummary | null = null;
  if (
    options?.includeWeeklyComparison &&
    weeks.compareWeek &&
    weeks.compareWeek !== weeks.latestWeek
  ) {
    const comparePayload = await cache.getWithCache({
      cacheKey: buildWeekScopedKey("question-results", questionSlug, weeks.compareWeek),
      ttlSeconds: DATA_TTL_SECONDS,
      forceRefresh: options?.forceRefresh,
      fetcher: (etag) =>
        fetchQuestionResults(
          questionSlug,
          weeks.compareWeek ?? undefined,
          buildReqOpts(
            DATA_TTL_SECONDS,
            ["genrank-results", `q-${questionSlug}`, `week-${weeks.compareWeek}`],
            options,
            etag,
          ),
        ),
    });
    weeklyComparison = compareWeeklyEntities(
      comparePayload.data.responses ?? [],
      latestPayload.data.responses ?? [],
    );
  }

  const entityLinks: Record<string, string> = {};
  for (const mention of audit.brandMentions) {
    entityLinks[mention.slug] = genrankEntityUrl(mention.slug);
  }

  const weekStart = latestPayload.data.week_start || weeks.latestWeek;
  return {
    question: latestPayload.data.question,
    categoryKey,
    weekStart,
    isoWeek: weekStartToIsoWeek(weekStart),
    compareWeek: weeklyComparison ? weeks.compareWeek : null,
    questionUrl: genrankQuestionUrl(questionSlug),
    categoryUrl: categoryKey ? genrankCategoryUrl(categoryKey) : null,
    weekCategoryUrl: categoryKey ? genrankWeekCategoryUrl(weekStart, categoryKey) : null,
    sourcesUrl: genrankSourcesUrl(),
    audit,
    weeklyComparison,
    entityLinks,
    rawResponses: latestPayload.data.responses ?? [],
    origin: latestPayload.origin,
    stale: latestPayload.stale,
  };
}

export async function getWeeklyChangesOverview(
  questionSlugs: readonly string[] = [
    "food-coffee-best-capsule-coffee",
    "food-tea-best-general",
    "food-energy-drinks-best-stamina-fatigue",
  ],
  options?: ServiceOptions,
): Promise<{
  latestWeek: string;
  compareWeek: string | null;
  highlights: WeeklyChangeHighlight[];
}> {
  const weeks = await getLatestCompletedWeeks(options);
  if (!weeks.compareWeek || weeks.compareWeek === weeks.latestWeek) {
    return {
      latestWeek: weeks.latestWeek,
      compareWeek: null,
      highlights: [],
    };
  }

  const highlights: WeeklyChangeHighlight[] = [];
  for (const slug of questionSlugs) {
    const data = await getQuestionAuditData(slug, {
      ...options,
      includeWeeklyComparison: true,
    });
    if (data.weeklyComparison && data.categoryKey) {
      highlights.push({
        categoryKey: data.categoryKey,
        questionSlug: slug,
        questionText: data.question.text,
        questionUrl: data.questionUrl,
        latestWeek: data.weekStart,
        compareWeek: weeks.compareWeek,
        comparison: data.weeklyComparison,
      });
    }
  }

  return {
    latestWeek: weeks.latestWeek,
    compareWeek: weeks.compareWeek,
    highlights,
  };
}

export function listAllCatalogDrinkIds(): string[] {
  return DRINK_CATALOG.map((d) => d.id);
}
