import { GenRankApiError, type GenRankFetchResult } from "@/lib/genrank/client";
import type { CachedPayload, QuotaSnapshot } from "@/lib/genrank/types";

export const RUNS_TTL_SECONDS = 6 * 60 * 60; // 6 hours
export const DATA_TTL_SECONDS = 24 * 60 * 60; // 24 hours
export const DEFAULT_MIN_DAILY_QUOTA_FLOOR = 20;

interface CacheRecord<T> {
  data: T;
  etag: string | null;
  cachedAtMs: number;
  expiresAtMs: number;
  quota: Partial<QuotaSnapshot>;
}

export interface GenRankCacheOptions {
  minDailyQuotaFloor?: number;
  nowMs?: () => number;
}

export interface FetchWithCacheParams<T> {
  cacheKey: string;
  ttlSeconds: number;
  fetcher: (etag: string | null) => Promise<GenRankFetchResult<T>>;
  forceRefresh?: boolean;
}

export interface GenRankCacheStore {
  getWithCache<T>(params: FetchWithCacheParams<T>): Promise<CachedPayload<T>>;
  getLastQuota(): Partial<QuotaSnapshot>;
  getEntryCount(): number;
  clear(): void;
}

export function buildWeekScopedKey(
  namespace: string,
  identifier: string,
  weekStart?: string | null,
): string {
  const weekPart = weekStart ? `week:${weekStart}` : "week:latest";
  return `${namespace}:${identifier}:${weekPart}`;
}

export function createGenRankCache(
  options: GenRankCacheOptions = {},
): GenRankCacheStore {
  const minDailyQuotaFloor =
    options.minDailyQuotaFloor ?? DEFAULT_MIN_DAILY_QUOTA_FLOOR;
  const nowMs = options.nowMs ?? (() => Date.now());
  const store = new Map<string, CacheRecord<unknown>>();
  let latestQuota: Partial<QuotaSnapshot> = {};

  function mergeQuota(quota: Partial<QuotaSnapshot>): void {
    if (Object.keys(quota).length > 0) {
      latestQuota = { ...latestQuota, ...quota };
    }
  }

  function isQuotaProtected(): boolean {
    if (
      typeof latestQuota.dailyRemaining === "number" &&
      latestQuota.dailyRemaining <= minDailyQuotaFloor
    ) {
      return true;
    }
    if (
      typeof latestQuota.monthlyRemaining === "number" &&
      latestQuota.monthlyRemaining <= minDailyQuotaFloor
    ) {
      return true;
    }
    return false;
  }

  async function getWithCache<T>(
    params: FetchWithCacheParams<T>,
  ): Promise<CachedPayload<T>> {
    const now = nowMs();
    const existing = store.get(params.cacheKey) as CacheRecord<T> | undefined;

    if (existing && !params.forceRefresh && now < existing.expiresAtMs) {
      return {
        data: existing.data,
        origin: "cache",
        stale: false,
        etag: existing.etag,
        cachedAt: new Date(existing.cachedAtMs).toISOString(),
        quota: latestQuota,
      };
    }

    // Best-effort quota guard: if we already have stale data and quota is critically low, preserve quota.
    if (existing && isQuotaProtected()) {
      return {
        data: existing.data,
        origin: "stale_fallback",
        stale: true,
        etag: existing.etag,
        cachedAt: new Date(existing.cachedAtMs).toISOString(),
        quota: latestQuota,
        errorCode: "QUOTA_GUARD_ACTIVE",
      };
    }

    try {
      const result = await params.fetcher(existing?.etag ?? null);
      mergeQuota(result.quota);

      if (result.notModified && existing) {
        const refreshed: CacheRecord<T> = {
          data: existing.data,
          etag: result.etag ?? existing.etag,
          cachedAtMs: now,
          expiresAtMs: now + params.ttlSeconds * 1000,
          quota: latestQuota,
        };
        store.set(params.cacheKey, refreshed);
        return {
          data: refreshed.data,
          origin: "not_modified",
          stale: false,
          etag: refreshed.etag,
          cachedAt: new Date(now).toISOString(),
          quota: latestQuota,
        };
      }

      if (result.data === null) {
        throw new GenRankApiError({
          message: "GenRank API returned an empty payload.",
          status: 502,
          code: "EMPTY_PAYLOAD",
          quota: result.quota,
        });
      }

      const record: CacheRecord<T> = {
        data: result.data,
        etag: result.etag,
        cachedAtMs: now,
        expiresAtMs: now + params.ttlSeconds * 1000,
        quota: latestQuota,
      };
      store.set(params.cacheKey, record);

      return {
        data: record.data,
        origin: "live",
        stale: false,
        etag: record.etag,
        cachedAt: new Date(now).toISOString(),
        quota: latestQuota,
      };
    } catch (error) {
      if (error instanceof GenRankApiError) {
        mergeQuota(error.quota);
      }

      if (existing) {
        const errorCode =
          error instanceof GenRankApiError ? error.code : "UPSTREAM_ERROR";
        return {
          data: existing.data,
          origin: "stale_fallback",
          stale: true,
          etag: existing.etag,
          cachedAt: new Date(existing.cachedAtMs).toISOString(),
          quota: latestQuota,
          errorCode,
        };
      }

      throw error;
    }
  }

  return {
    getWithCache,
    getLastQuota: () => ({ ...latestQuota }),
    getEntryCount: () => store.size,
    clear: () => {
      store.clear();
      latestQuota = {};
    },
  };
}

export const defaultGenRankCache: GenRankCacheStore = createGenRankCache();
