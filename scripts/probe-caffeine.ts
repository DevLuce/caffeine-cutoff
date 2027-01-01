import fs from "node:fs";
import path from "node:path";

const DEFAULT_BASE_URL = "https://www.genrank.com/api/v2";
const MAX_FULL_PROBE_CALLS = 25;
const MAX_SUPPLEMENT_CALLS = 10;

const HEADER_NAMES = [
  "etag",
  "cache-control",
  "x-quota-limit",
  "x-quota-remaining",
  "x-quota-month-limit",
  "x-quota-month-remaining",
  "x-ratelimit-limit",
  "x-ratelimit-remaining",
  "x-ratelimit-reset",
  "x-genrank-stale",
  "retry-after",
] as const;

const CORE_CATEGORY_KEYS = [
  "products-food-coffee",
  "products-food-tea",
  "products-food-energy-drinks",
  "places-cafes",
  "products-health-sleep",
] as const;

const CORE_QUESTION_SLUGS: Array<{ categoryKey: string; slug: string }> = [
  { categoryKey: "products-food-coffee", slug: "food-coffee-best-decaf-coffee" },
  { categoryKey: "products-food-coffee", slug: "cold-brew-coffee-concentrates" },
  { categoryKey: "products-food-coffee", slug: "food-coffee-best-rtd-coffee" },
  { categoryKey: "products-food-coffee", slug: "coffee-brands-ko" },
  { categoryKey: "products-food-coffee", slug: "food-coffee-best-capsule-coffee" },
  { categoryKey: "products-food-tea", slug: "tea-brands-relaxation-winding-down-ko" },
  { categoryKey: "products-food-tea", slug: "teas-relaxation-winding-down-ko" },
  { categoryKey: "products-food-tea", slug: "food-tea-best-green-tea" },
  { categoryKey: "products-food-tea", slug: "food-tea-best-general" },
  {
    categoryKey: "products-food-energy-drinks",
    slug: "food-energy-drinks-best-caffeine-content",
  },
  {
    categoryKey: "products-food-energy-drinks",
    slug: "food-energy-drinks-best-stamina-fatigue",
  },
];

interface ProbeCallRecord<T = unknown> {
  callIndex: number;
  endpoint: string;
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  data: T | null;
  errorText?: string;
}

interface RunItem {
  id?: string;
  week_start?: string;
  scope?: string;
  status?: string;
  questions_total?: number;
  questions_completed?: number;
  completed_at?: string | null;
}

interface RunsResponse {
  runs?: RunItem[];
}

interface CategoryItem {
  key?: string;
  name_ko?: string;
  name_en?: string;
  level?: number;
  geo_mode?: string;
  questions?: number;
  regional_questions?: number;
  brands?: number;
  parent_key?: string | null;
}

interface CategoriesResponse {
  total?: number;
  categories?: CategoryItem[];
}

interface QuestionItem {
  id?: string;
  slug?: string;
  text?: string;
  intent?: string;
  region_id?: string | null;
}

interface QuestionsResponse {
  category?: Record<string, unknown>;
  questions?: QuestionItem[];
}

interface RankingsResponse {
  week_start?: string;
  previous_week?: string | null;
  methodology_version?: string;
  total?: number;
  rankings?: Array<Record<string, unknown>>;
}

interface QuestionResultsResponse {
  question?: Record<string, unknown>;
  week_start?: string;
  methodology_version?: string;
  models?: Array<Record<string, unknown>>;
  responses?: Array<Record<string, unknown>>;
  cells_4w?: Record<string, unknown>;
  entities?: Array<Record<string, unknown>>;
}

function loadEnvLocal(): Record<string, string> {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return {};
  const content = fs.readFileSync(envPath, "utf8");
  const parsed: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1).trim();
    }
    if (key) parsed[key] = value;
  }
  return parsed;
}

function resolveConfig(): { apiKey: string; baseUrl: string } {
  const envLocal = loadEnvLocal();
  const apiKey = (process.env.GENRANK_API_KEY ?? envLocal.GENRANK_API_KEY ?? "").trim();
  if (!apiKey) {
    throw new Error("GENRANK_API_KEY is missing in environment or .env.local");
  }
  const baseUrl = (
    process.env.GENRANK_API_BASE_URL ??
    envLocal.GENRANK_API_BASE_URL ??
    DEFAULT_BASE_URL
  )
    .trim()
    .replace(/\/+$/, "");
  return { apiKey, baseUrl: baseUrl || DEFAULT_BASE_URL };
}

function createApiClient(apiKey: string, baseUrl: string, maxCalls: number) {
  let callCount = 0;
  let lastQuota: Record<string, string> = {};

  async function apiGet<T>(endpoint: string): Promise<ProbeCallRecord<T>> {
    if (callCount >= maxCalls) {
      throw new Error(`Probe call budget exceeded (${maxCalls})`);
    }
    callCount += 1;
    const url = `${baseUrl}${endpoint}`;
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
    });
    const headers: Record<string, string> = {};
    for (const h of HEADER_NAMES) {
      const v = res.headers.get(h);
      if (v !== null) headers[h] = v;
    }
    if (headers["x-quota-remaining"] || headers["x-quota-month-remaining"]) {
      lastQuota = {
        dailyLimit: headers["x-quota-limit"] ?? "",
        dailyRemaining: headers["x-quota-remaining"] ?? "",
        monthLimit: headers["x-quota-month-limit"] ?? "",
        monthRemaining: headers["x-quota-month-remaining"] ?? "",
      };
    }

    let data: T | null = null;
    let errorText: string | undefined;
    if (res.ok) {
      data = (await res.json()) as T;
    } else {
      errorText = (await res.text()).slice(0, 400);
    }

    console.log(
      `[${callCount}/${maxCalls}] GET ${endpoint} -> ${res.status} (daily rem: ${headers["x-quota-remaining"] ?? "?"})`,
    );
    return {
      callIndex: callCount,
      endpoint,
      status: res.status,
      ok: res.ok,
      headers,
      data,
      ...(errorText ? { errorText } : {}),
    };
  }

  return {
    apiGet,
    getCallCount: () => callCount,
    getLastQuota: () => lastQuota,
  };
}

async function runSupplement(): Promise<void> {
  const { apiKey, baseUrl } = resolveConfig();
  const outPath = path.resolve(process.cwd(), ".probe-output/gate0-caffeine-raw.json");
  if (!fs.existsSync(outPath)) {
    throw new Error("Missing .probe-output/gate0-caffeine-raw.json; run full probe first.");
  }

  const existing = JSON.parse(fs.readFileSync(outPath, "utf8")) as {
    totalApiCalls: number;
    latestWeek: string | null;
    selectedCategories: string[];
    categoryQuestions: Record<string, QuestionItem[]>;
    categoryRankings: Record<string, RankingsResponse | null>;
    latestQuestionResults: Array<{
      categoryKey: string;
      slug: string;
      week: string | null;
      result: QuestionResultsResponse | null;
    }>;
    lastQuota: Record<string, string>;
    supplementedAt?: string;
    supplementApiCalls?: number;
  };

  const client = createApiClient(apiKey, baseUrl, MAX_SUPPLEMENT_CALLS);
  const latestWeek = existing.latestWeek ?? "2026-12-27";
  const weekParam = `&week=${encodeURIComponent(latestWeek)}`;

  // 1-2: places-cafes questions + rankings
  const cafeQ = await client.apiGet<QuestionsResponse>(
    "/categories/places-cafes/questions?language=ko",
  );
  existing.categoryQuestions["places-cafes"] = cafeQ.data?.questions ?? [];

  const cafeR = await client.apiGet<RankingsResponse>(
    `/categories/places-cafes/rankings?language=ko${weekParam}`,
  );
  existing.categoryRankings["places-cafes"] = cafeR.data;

  if (!existing.selectedCategories.includes("places-cafes")) {
    existing.selectedCategories = [
      ...existing.selectedCategories.filter((k) => !k.includes("vehicle")),
      "places-cafes",
    ];
  }

  // 3-10: 8 high-priority caffeine/afternoon/decaf/tea/energy questions
  const supplementQuestions: Array<{ categoryKey: string; slug: string }> = [
    { categoryKey: "products-food-coffee", slug: "food-coffee-best-decaf-coffee" },
    { categoryKey: "products-food-coffee", slug: "cold-brew-coffee-concentrates" },
    { categoryKey: "products-food-coffee", slug: "food-coffee-best-rtd-coffee" },
    { categoryKey: "products-food-coffee", slug: "coffee-brands-ko" },
    { categoryKey: "products-food-tea", slug: "tea-brands-relaxation-winding-down-ko" },
    { categoryKey: "products-food-tea", slug: "teas-relaxation-winding-down-ko" },
    { categoryKey: "products-food-tea", slug: "food-tea-best-green-tea" },
    {
      categoryKey: "products-food-energy-drinks",
      slug: "food-energy-drinks-best-caffeine-content",
    },
  ];

  const existingSlugs = new Set(existing.latestQuestionResults.map((x) => x.slug));
  for (const item of supplementQuestions) {
    if (existingSlugs.has(item.slug)) continue;
    const res = await client.apiGet<QuestionResultsResponse>(
      `/questions/${encodeURIComponent(item.slug)}/results?language=ko${weekParam}`,
    );
    existing.latestQuestionResults.push({
      categoryKey: item.categoryKey,
      slug: item.slug,
      week: res.data?.week_start ?? latestWeek,
      result: res.data,
    });
  }

  existing.supplementedAt = new Date().toISOString();
  existing.supplementApiCalls = client.getCallCount();
  existing.totalApiCalls = (existing.totalApiCalls ?? 0) + client.getCallCount();
  existing.lastQuota = client.getLastQuota();

  fs.writeFileSync(outPath, JSON.stringify(existing, null, 2), "utf8");
  console.log(
    `\nSupplement complete (${client.getCallCount()}/${MAX_SUPPLEMENT_CALLS} calls). Quota:`,
    JSON.stringify(client.getLastQuota()),
  );
}

async function runFullProbe(): Promise<void> {
  const { apiKey, baseUrl } = resolveConfig();
  const client = createApiClient(apiKey, baseUrl, MAX_FULL_PROBE_CALLS);

  // 1. National runs (8 weeks)
  const runsRes = await client.apiGet<RunsResponse>("/runs?language=ko&scope=national&weeks=8");
  const allRuns = runsRes.data?.runs ?? [];
  const completedRuns = allRuns.filter(
    (r) => r.status === "completed" && r.week_start && (r.questions_total ?? 0) >= 1000,
  );
  const latestWeek = completedRuns[0]?.week_start ?? null;
  const prevWeek = completedRuns[1]?.week_start ?? null;
  const olderWeek = completedRuns[2]?.week_start ?? prevWeek;

  // 2. All categories (ko)
  const catsRes = await client.apiGet<CategoriesResponse>("/categories?language=ko&limit=1000");
  const allCategories = catsRes.data?.categories ?? [];
  const caffeineKeywordRegex =
    /(coffee|tea|energy-drinks|cafes|sleep|softdrinks|커피|차\(티\)|에너지|카페|수면|탄산음료)/i;
  const matchedCategories = allCategories.filter((c) =>
    caffeineKeywordRegex.test(`${c.key ?? ""} ${c.name_ko ?? ""} ${c.name_en ?? ""}`),
  );

  // 3-12: 5 core categories questions + rankings (10 calls)
  const categoryQuestions: Record<string, QuestionItem[]> = {};
  const categoryRankings: Record<string, RankingsResponse | null> = {};
  const weekParam = latestWeek ? `&week=${encodeURIComponent(latestWeek)}` : "";

  for (const key of CORE_CATEGORY_KEYS) {
    const qRes = await client.apiGet<QuestionsResponse>(
      `/categories/${encodeURIComponent(key)}/questions?language=ko`,
    );
    categoryQuestions[key] = qRes.data?.questions ?? [];
    const rRes = await client.apiGet<RankingsResponse>(
      `/categories/${encodeURIComponent(key)}/rankings?language=ko${weekParam}`,
    );
    categoryRankings[key] = rRes.data;
  }

  // 13-22: 10 core questions (latest week)
  const latestQuestionResults: Array<{
    categoryKey: string;
    slug: string;
    week: string | null;
    result: QuestionResultsResponse | null;
  }> = [];

  for (const item of CORE_QUESTION_SLUGS.slice(0, 10)) {
    const res = await client.apiGet<QuestionResultsResponse>(
      `/questions/${encodeURIComponent(item.slug)}/results?language=ko${weekParam}`,
    );
    latestQuestionResults.push({
      categoryKey: item.categoryKey,
      slug: item.slug,
      week: res.data?.week_start ?? latestWeek,
      result: res.data,
    });
  }

  // 23-25: 3 questions compared against older week
  const prevWeekResults: Array<{
    categoryKey: string;
    slug: string;
    week: string;
    result: QuestionResultsResponse | null;
  }> = [];
  if (olderWeek && olderWeek !== latestWeek) {
    for (const item of CORE_QUESTION_SLUGS.slice(0, 3)) {
      if (client.getCallCount() >= MAX_FULL_PROBE_CALLS) break;
      const res = await client.apiGet<QuestionResultsResponse>(
        `/questions/${encodeURIComponent(item.slug)}/results?language=ko&week=${encodeURIComponent(olderWeek)}`,
      );
      prevWeekResults.push({
        categoryKey: item.categoryKey,
        slug: item.slug,
        week: res.data?.week_start ?? olderWeek,
        result: res.data,
      });
    }
  }

  const outDir = path.resolve(process.cwd(), ".probe-output");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "gate0-caffeine-raw.json");
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        probedAt: new Date().toISOString(),
        totalApiCalls: client.getCallCount(),
        maxBudget: MAX_FULL_PROBE_CALLS,
        lastQuota: client.getLastQuota(),
        runs: allRuns,
        completedRuns,
        latestWeek,
        prevWeek,
        olderWeek,
        matchedCategories,
        selectedCategories: [...CORE_CATEGORY_KEYS],
        categoryQuestions,
        categoryRankings,
        latestQuestionResults,
        prevWeekResults,
      },
      null,
      2,
    ),
    "utf8",
  );
  console.log(
    `\nSaved probe output to ${outPath} (${client.getCallCount()}/${MAX_FULL_PROBE_CALLS} calls). Quota:`,
    JSON.stringify(client.getLastQuota()),
  );
}

const isSupplement = process.argv.includes("--supplement");
(isSupplement ? runSupplement() : runFullProbe()).catch((err) => {
  console.error("[probe-caffeine] Failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
