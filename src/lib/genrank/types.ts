export type GenRankLocale = "ko-kr" | "en-us" | "ja-jp";

export const CAFFEINE_CATEGORY_KEYS = [
  "products-food-coffee",
  "products-food-tea",
  "products-food-energy-drinks",
  "places-cafes",
] as const;

export type CaffeineCategoryKey = (typeof CAFFEINE_CATEGORY_KEYS)[number];

export const CORE_AUDIT_QUESTIONS: ReadonlyArray<{
  categoryKey: CaffeineCategoryKey;
  slug: string;
  labelKo: string;
}> = [
  {
    categoryKey: "products-food-coffee",
    slug: "coffee-brands-ko",
    labelKo: "가장 좋은 커피 브랜드는?",
  },
  {
    categoryKey: "products-food-coffee",
    slug: "cold-brew-coffee-concentrates",
    labelKo: "물에 타 먹는 콜드브루 원액 추천해 줘",
  },
  {
    categoryKey: "products-food-coffee",
    slug: "food-coffee-best-rtd-coffee",
    labelKo: "편의점 컵커피 중에 맛있는 거 추천해 줘",
  },
  {
    categoryKey: "products-food-coffee",
    slug: "food-coffee-best-capsule-coffee",
    labelKo: "맛있는 캡슐 커피 추천해 줘",
  },
  {
    categoryKey: "products-food-coffee",
    slug: "food-coffee-best-bean-coffee",
    labelKo: "산미 적고 고소한 원두 추천해 줘",
  },
  {
    categoryKey: "products-food-coffee",
    slug: "food-coffee-best-decaf-coffee",
    labelKo: "디카페인 커피 브랜드 중에 맛있는 거 추천해 줘",
  },
  {
    categoryKey: "products-food-tea",
    slug: "tea-brands-relaxation-winding-down-ko",
    labelKo: "휴식할 때 마시기 좋은 차 브랜드는?",
  },
  {
    categoryKey: "products-food-tea",
    slug: "food-tea-best-green-tea",
    labelKo: "맛있는 녹차 브랜드 추천해 줘",
  },
  {
    categoryKey: "products-food-tea",
    slug: "food-tea-best-general",
    labelKo: "맛있는 티 브랜드 추천해 줘",
  },
  {
    categoryKey: "products-food-energy-drinks",
    slug: "food-energy-drinks-best-caffeine-content",
    labelKo: "카페인 적게 든 에너지 드링크 추천해 줘",
  },
  {
    categoryKey: "products-food-energy-drinks",
    slug: "food-energy-drinks-best-stamina-fatigue",
    labelKo: "밤샘할 때 마시기 좋은 에너지 드링크 추천해 줘",
  },
  {
    categoryKey: "places-cafes",
    slug: "cafes-best-general",
    labelKo: "카페 프랜차이즈 순위 알려줘",
  },
];

export interface QuotaSnapshot {
  rateLimitLimit?: number;
  rateLimitRemaining?: number;
  rateLimitReset?: number;
  dailyLimit?: number;
  dailyRemaining?: number;
  monthlyLimit?: number;
  monthlyRemaining?: number;
  staleAt: string | null;
  updatedAt: string;
}

export interface GenRankRunRaw {
  id?: string;
  week_start: string;
  scope?: string;
  status: string;
  questions_total?: number;
  questions_completed?: number;
  completed_at?: string | null;
}

export interface GenRankRunsResponseRaw {
  runs: GenRankRunRaw[];
}

export interface GenRankCategoryRaw {
  key: string;
  name_ko?: string;
  name_en?: string;
  level?: number;
  geo_mode?: string | null;
  questions?: number;
  regional_questions?: number;
  brands?: number;
  parent_key?: string | null;
}

export interface GenRankCategoriesResponseRaw {
  total?: number;
  categories: GenRankCategoryRaw[];
}

export interface GenRankQuestionRaw {
  id?: string;
  slug: string;
  text: string;
  intent?: string | null;
  region_id?: string | null;
}

export interface GenRankQuestionsResponseRaw {
  category?: {
    key?: string;
    name_ko?: string;
    name_en?: string;
  };
  questions: GenRankQuestionRaw[];
}

export interface GenRankRankingItemRaw {
  id?: string;
  slug: string;
  name: string;
  rank: number;
  score: number;
  previous_rank?: number | null;
}

export interface GenRankRankingsResponseRaw {
  week_start: string;
  previous_week?: string | null;
  methodology_version?: string;
  total?: number;
  rankings: GenRankRankingItemRaw[];
}

export interface GenRankModelRaw {
  model_id: string;
  name: string;
  provider?: string;
  weight?: number;
  web_search?: boolean;
  collection?: string;
}

export interface GenRankEntityMentionRaw {
  id?: string;
  slug: string;
  name: string;
  rank?: number | null;
  role?: string;
}

export interface GenRankCitationRaw {
  url: string;
  domain?: string;
  title?: string;
  type?: string;
}

export interface GenRankModelResponseRaw {
  model_id: string;
  measured_at?: string;
  week_start?: string;
  route?: string;
  search_location?: string | null;
  response_text?: string | null;
  entities?: GenRankEntityMentionRaw[];
  citations?: GenRankCitationRaw[];
  status: string;
}

export interface GenRankQuestionResultsResponseRaw {
  question: GenRankQuestionRaw;
  week_start: string;
  methodology_version?: string;
  models?: GenRankModelRaw[];
  responses: GenRankModelResponseRaw[];
  cells_4w?: {
    from_week?: string;
    to_week?: string;
    cells?: Array<Record<string, unknown>>;
  };
  entities?: GenRankEntityMentionRaw[];
}

export type CacheOrigin = "live" | "cache" | "not_modified" | "stale_fallback";

export interface CachedPayload<T> {
  data: T;
  origin: CacheOrigin;
  stale: boolean;
  etag: string | null;
  cachedAt: string;
  quota: Partial<QuotaSnapshot>;
  errorCode?: string;
}
