import type {
  GenRankCategoriesResponseRaw,
  GenRankQuestionResultsResponseRaw,
  GenRankQuestionsResponseRaw,
  GenRankRankingsResponseRaw,
  GenRankRunsResponseRaw,
  QuotaSnapshot,
} from "@/lib/genrank/types";

const DEFAULT_BASE_URL = "https://www.genrank.com/api/v2";
const DEFAULT_TIMEOUT_MS = 12_000;

function assertServerRuntime(): void {
  if (typeof window !== "undefined") {
    throw new Error(
      "GenRank API client is server-only and must never be called from browser code.",
    );
  }
}

export interface GenRankRequestOptions {
  etag?: string | null;
  revalidateSeconds?: number;
  cacheTags?: string[];
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export interface GenRankFetchResult<T> {
  status: number;
  notModified: boolean;
  data: T | null;
  etag: string | null;
  quota: Partial<QuotaSnapshot>;
  staleAt: string | null;
}

export class GenRankApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryAfterSeconds: number | null;
  readonly quota: Partial<QuotaSnapshot>;

  constructor(params: {
    message: string;
    status: number;
    code: string;
    retryAfterSeconds?: number | null;
    quota?: Partial<QuotaSnapshot>;
  }) {
    super(params.message);
    this.name = "GenRankApiError";
    this.status = params.status;
    this.code = params.code;
    this.retryAfterSeconds = params.retryAfterSeconds ?? null;
    this.quota = params.quota ?? {};
  }
}

function parseOptionalInt(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseQuotaHeaders(headers: Headers): Partial<QuotaSnapshot> {
  const rateLimitLimit = parseOptionalInt(headers.get("x-ratelimit-limit"));
  const rateLimitRemaining = parseOptionalInt(headers.get("x-ratelimit-remaining"));
  const rateLimitReset = parseOptionalInt(headers.get("x-ratelimit-reset"));
  const dailyLimit = parseOptionalInt(headers.get("x-quota-limit"));
  const dailyRemaining = parseOptionalInt(headers.get("x-quota-remaining"));
  const monthlyLimit = parseOptionalInt(headers.get("x-quota-month-limit"));
  const monthlyRemaining = parseOptionalInt(headers.get("x-quota-month-remaining"));
  const staleAt = headers.get("x-genrank-stale");

  return {
    ...(rateLimitLimit !== null ? { rateLimitLimit } : {}),
    ...(rateLimitRemaining !== null ? { rateLimitRemaining } : {}),
    ...(rateLimitReset !== null ? { rateLimitReset } : {}),
    ...(dailyLimit !== null ? { dailyLimit } : {}),
    ...(dailyRemaining !== null ? { dailyRemaining } : {}),
    ...(monthlyLimit !== null ? { monthlyLimit } : {}),
    ...(monthlyRemaining !== null ? { monthlyRemaining } : {}),
    staleAt: staleAt ?? null,
    updatedAt: new Date().toISOString(),
  };
}

function resolveApiConfig(): { apiKey: string; baseUrl: string } {
  const apiKey = (process.env.GENRANK_API_KEY ?? "").trim();
  if (!apiKey) {
    throw new GenRankApiError({
      message: "GENRANK_API_KEY 환경변수가 설정되지 않았습니다.",
      status: 503,
      code: "MISSING_API_KEY",
    });
  }

  const baseUrl = (process.env.GENRANK_API_BASE_URL ?? DEFAULT_BASE_URL)
    .trim()
    .replace(/\/+$/, "");

  return {
    apiKey,
    baseUrl: baseUrl || DEFAULT_BASE_URL,
  };
}

export async function genrankFetch<T>(
  pathWithQuery: string,
  options: GenRankRequestOptions = {},
): Promise<GenRankFetchResult<T>> {
  assertServerRuntime();
  const { apiKey, baseUrl } = resolveApiConfig();
  const fetchFn = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    Accept: "application/json",
  };
  if (options.etag) {
    headers["If-None-Match"] = options.etag;
  }

  const normalizedPath = pathWithQuery.startsWith("/")
    ? pathWithQuery
    : `/${pathWithQuery}`;
  const url = `${baseUrl}${normalizedPath}`;

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  const requestInit: RequestInit & {
    next?: { revalidate?: number; tags?: string[] };
  } = {
    method: "GET",
    headers,
    signal: controller.signal,
  };

  if (
    (typeof options.revalidateSeconds === "number" && options.revalidateSeconds > 0) ||
    (options.cacheTags && options.cacheTags.length > 0)
  ) {
    requestInit.next = {
      ...(typeof options.revalidateSeconds === "number" && options.revalidateSeconds > 0
        ? { revalidate: options.revalidateSeconds }
        : {}),
      ...(options.cacheTags && options.cacheTags.length > 0
        ? { tags: options.cacheTags }
        : {}),
    };
  }

  let response: Response;
  try {
    response = await fetchFn(url, requestInit);
  } catch (error) {
    const isAbort = error instanceof Error && error.name === "AbortError";
    throw new GenRankApiError({
      message: isAbort
        ? "GenRank API 응답 시간이 초과되었습니다."
        : "GenRank API 서버와 연결하지 못했습니다.",
      status: 503,
      code: isAbort ? "UPSTREAM_TIMEOUT" : "NETWORK_ERROR",
    });
  } finally {
    clearTimeout(timeoutHandle);
  }

  const quota = parseQuotaHeaders(response.headers);
  const etag = response.headers.get("etag");
  const staleAt = response.headers.get("x-genrank-stale");

  if (response.status === 304) {
    return {
      status: 304,
      notModified: true,
      data: null,
      etag: etag ?? options.etag ?? null,
      quota,
      staleAt,
    };
  }

  if (!response.ok) {
    let code = response.status === 429 ? "RATE_LIMITED" : `HTTP_${response.status}`;
    let message =
      response.status === 429
        ? "GenRank API 호출 한도에 도달했습니다. 캐시된 측정 데이터로 전환합니다."
        : `GenRank API 오류 (HTTP ${response.status})`;
    let retryAfterSeconds = parseOptionalInt(response.headers.get("retry-after"));

    try {
      const body = (await response.json()) as {
        code?: string;
        error?: string;
        retry_after_seconds?: number;
      };
      if (typeof body.code === "string" && body.code.length > 0) {
        code = body.code;
      }
      if (typeof body.error === "string" && body.error.length > 0) {
        message = body.error;
      }
      if (
        retryAfterSeconds === null &&
        typeof body.retry_after_seconds === "number" &&
        Number.isFinite(body.retry_after_seconds)
      ) {
        retryAfterSeconds = Math.ceil(body.retry_after_seconds);
      }
    } catch {
      // Ignore non-JSON error body to prevent leaking upstream HTML or secrets.
    }

    throw new GenRankApiError({
      message,
      status: response.status,
      code,
      retryAfterSeconds,
      quota,
    });
  }

  let data: T;
  try {
    data = (await response.json()) as T;
  } catch {
    throw new GenRankApiError({
      message: "GenRank API 응답 JSON을 해석하지 못했습니다.",
      status: 502,
      code: "INVALID_JSON",
      quota,
    });
  }

  return {
    status: response.status,
    notModified: false,
    data,
    etag,
    quota,
    staleAt,
  };
}

export function fetchNationalRuns(
  weeks = 8,
  options?: GenRankRequestOptions,
): Promise<GenRankFetchResult<GenRankRunsResponseRaw>> {
  return genrankFetch<GenRankRunsResponseRaw>(
    `/runs?language=ko&scope=national&weeks=${encodeURIComponent(String(weeks))}`,
    options,
  );
}

export function fetchCategories(
  options?: GenRankRequestOptions,
): Promise<GenRankFetchResult<GenRankCategoriesResponseRaw>> {
  return genrankFetch<GenRankCategoriesResponseRaw>(
    "/categories?language=ko&limit=1000",
    options,
  );
}

export function fetchCategoryQuestions(
  categoryKey: string,
  options?: GenRankRequestOptions,
): Promise<GenRankFetchResult<GenRankQuestionsResponseRaw>> {
  return genrankFetch<GenRankQuestionsResponseRaw>(
    `/categories/${encodeURIComponent(categoryKey)}/questions?language=ko`,
    options,
  );
}

export function fetchCategoryRankings(
  categoryKey: string,
  weekStart?: string,
  options?: GenRankRequestOptions,
): Promise<GenRankFetchResult<GenRankRankingsResponseRaw>> {
  const weekQuery = weekStart ? `&week=${encodeURIComponent(weekStart)}` : "";
  return genrankFetch<GenRankRankingsResponseRaw>(
    `/categories/${encodeURIComponent(categoryKey)}/rankings?language=ko${weekQuery}`,
    options,
  );
}

export function fetchQuestionResults(
  questionSlug: string,
  weekStart?: string,
  options?: GenRankRequestOptions,
): Promise<GenRankFetchResult<GenRankQuestionResultsResponseRaw>> {
  const weekQuery = weekStart ? `&week=${encodeURIComponent(weekStart)}` : "";
  return genrankFetch<GenRankQuestionResultsResponseRaw>(
    `/questions/${encodeURIComponent(questionSlug)}/results?language=ko${weekQuery}`,
    options,
  );
}
