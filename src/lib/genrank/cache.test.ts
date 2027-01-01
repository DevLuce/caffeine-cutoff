import { describe, expect, it, vi } from "vitest";
import { buildWeekScopedKey, createGenRankCache } from "@/lib/genrank/cache";
import { GenRankApiError } from "@/lib/genrank/client";
import { selectCompletedWeeklyRuns } from "@/lib/genrank/service";

describe("GenRank cache, ETag, quota guard, and weekly run selection", () => {
  it("caches live responses, refreshes on 304 Not Modified, and auto-rolls over on new week_start", async () => {
    let clock = 1_000_000;
    const cache = createGenRankCache({ nowMs: () => clock });
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        notModified: false,
        data: { value: "w53" },
        etag: '"etag-1"',
        quota: { dailyRemaining: 800, staleAt: null, updatedAt: "2027-01-01T00:00:00Z" },
        staleAt: null,
      })
      .mockResolvedValueOnce({
        status: 304,
        notModified: true,
        data: null,
        etag: '"etag-1"',
        quota: { dailyRemaining: 799, staleAt: null, updatedAt: "2027-01-01T01:00:00Z" },
        staleAt: null,
      })
      .mockResolvedValueOnce({
        status: 200,
        notModified: false,
        data: { value: "w01" },
        etag: '"etag-2"',
        quota: { dailyRemaining: 798, staleAt: null, updatedAt: "2027-01-03T00:00:00Z" },
        staleAt: null,
      });

    const keyW53 = buildWeekScopedKey("rankings", "products-food-coffee", "2026-12-27");
    const first = await cache.getWithCache({
      cacheKey: keyW53,
      ttlSeconds: 60,
      fetcher,
    });
    expect(first.origin).toBe("live");
    expect(first.data).toEqual({ value: "w53" });
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Within TTL -> memory cache hit
    clock += 30_000;
    const second = await cache.getWithCache({
      cacheKey: keyW53,
      ttlSeconds: 60,
      fetcher,
    });
    expect(second.origin).toBe("cache");
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Past TTL -> sends If-None-Match ETag -> receives 304 Not Modified
    clock += 40_000;
    const third = await cache.getWithCache({
      cacheKey: keyW53,
      ttlSeconds: 60,
      fetcher,
    });
    expect(third.origin).toBe("not_modified");
    expect(third.data).toEqual({ value: "w53" });
    expect(fetcher).toHaveBeenNthCalledWith(2, '"etag-1"');

    // New week_start published -> distinct week-scoped key triggers fresh fetch automatically
    const keyW01 = buildWeekScopedKey("rankings", "products-food-coffee", "2027-01-03");
    const fourth = await cache.getWithCache({
      cacheKey: keyW01,
      ttlSeconds: 60,
      fetcher,
    });
    expect(fourth.origin).toBe("live");
    expect(fourth.data).toEqual({ value: "w01" });
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it("activates best-effort quota guard and falls back to stale cache when daily quota is critically low", async () => {
    let clock = 1_000_000;
    const cache = createGenRankCache({ minDailyQuotaFloor: 25, nowMs: () => clock });
    const fetcher = vi.fn().mockResolvedValueOnce({
      status: 200,
      notModified: false,
      data: { ok: true },
      etag: '"e1"',
      quota: { dailyRemaining: 20, staleAt: null, updatedAt: "2027-01-01T00:00:00Z" },
      staleAt: null,
    });

    await cache.getWithCache({ cacheKey: "k1", ttlSeconds: 10, fetcher });
    clock += 20_000; // expire entry

    const guarded = await cache.getWithCache({ cacheKey: "k1", ttlSeconds: 10, fetcher });
    expect(guarded.origin).toBe("stale_fallback");
    expect(guarded.stale).toBe(true);
    expect(guarded.errorCode).toBe("QUOTA_GUARD_ACTIVE");
    expect(fetcher).toHaveBeenCalledTimes(1); // did not burn quota
  });

  it("falls back to stale cache on 429 or network failure, and throws if no cache exists", async () => {
    let clock = 1_000_000;
    const cache = createGenRankCache({ nowMs: () => clock });
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        notModified: false,
        data: { cached: "yes" },
        etag: null,
        quota: { dailyRemaining: 500, staleAt: null, updatedAt: "2027-01-01T00:00:00Z" },
        staleAt: null,
      })
      .mockRejectedValueOnce(
        new GenRankApiError({
          message: "Rate limited",
          status: 429,
          code: "RATE_LIMITED",
          retryAfterSeconds: 60,
        }),
      );

    await cache.getWithCache({ cacheKey: "k2", ttlSeconds: 10, fetcher });
    clock += 15_000;

    const fallback = await cache.getWithCache({ cacheKey: "k2", ttlSeconds: 10, fetcher });
    expect(fallback.origin).toBe("stale_fallback");
    expect(fallback.stale).toBe(true);
    expect(fallback.errorCode).toBe("RATE_LIMITED");
    expect(fallback.data).toEqual({ cached: "yes" });

    // No prior cache -> error propagates cleanly
    await expect(
      cache.getWithCache({
        cacheKey: "uncached",
        ttlSeconds: 10,
        fetcher: async () => {
          throw new GenRankApiError({
            message: "Timeout",
            status: 503,
            code: "UPSTREAM_TIMEOUT",
          });
        },
      }),
    ).rejects.toThrow("Timeout");
  });

  it("filters out failed and partial runs when selecting completed national weekly runs", () => {
    const selected = selectCompletedWeeklyRuns([
      { week_start: "2026-12-27", status: "failed", questions_total: 3 },
      { week_start: "2026-12-27", status: "completed", questions_total: 500 },
      { week_start: "2026-12-27", status: "completed", questions_total: 2939 },
      { week_start: "2026-12-20", status: "completed", questions_total: 2938 },
      { week_start: "2026-12-13", status: "completed", questions_total: 2929 },
    ]);

    expect(selected.map((r) => r.week_start)).toEqual([
      "2026-12-27",
      "2026-12-20",
      "2026-12-13",
    ]);
    expect(selected[0]?.questions_total).toBe(2939);
  });
});
