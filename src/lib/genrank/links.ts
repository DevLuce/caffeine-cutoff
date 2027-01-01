import type { GenRankLocale } from "@/lib/genrank/types";

const GENRANK_SITE_ORIGIN = "https://www.genrank.com";
const ISO_WEEK_PATTERN = /^\d{4}-\d{2}$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function normalizeLocale(locale: GenRankLocale = "ko-kr"): GenRankLocale {
  return locale;
}

/**
 * Converts a GenRank `week_start` (Sunday, YYYY-MM-DD) into the site's ISO week slug `YYYY-WW`.
 * Example: Sunday `2026-12-27` represents the week whose Thursday is `2026-12-31` -> `2026-53`.
 */
export function weekStartToIsoWeek(weekStartOrIsoWeek: string): string {
  const trimmed = weekStartOrIsoWeek.trim();
  if (ISO_WEEK_PATTERN.test(trimmed)) {
    return trimmed;
  }

  const match = DATE_PATTERN.exec(trimmed);
  if (!match) {
    throw new Error(`Invalid week_start or ISO week format: "${weekStartOrIsoWeek}"`);
  }

  const year = Number.parseInt(match[1] ?? "", 10);
  const month = Number.parseInt(match[2] ?? "", 10);
  const day = Number.parseInt(match[3] ?? "", 10);

  const startDate = new Date(Date.UTC(year, month - 1, day));
  if (
    startDate.getUTCFullYear() !== year ||
    startDate.getUTCMonth() !== month - 1 ||
    startDate.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date for week_start: "${weekStartOrIsoWeek}"`);
  }

  // GenRank week_start is Sunday (UTC day 0); if Sunday, its Thursday is +4 days.
  // For any other weekday (Mon=1..Sat=6), compute standard ISO Thursday of that week.
  const utcDay = startDate.getUTCDay();
  const daysToThursday = utcDay === 0 ? 4 : 4 - utcDay;
  const thursday = new Date(startDate.getTime() + daysToThursday * 86_400_000);

  const isoYear = thursday.getUTCFullYear();
  const jan1 = new Date(Date.UTC(isoYear, 0, 1));
  const dayOfYear = Math.floor((thursday.getTime() - jan1.getTime()) / 86_400_000) + 1;
  const isoWeek = Math.ceil(dayOfYear / 7);

  return `${isoYear}-${String(isoWeek).padStart(2, "0")}`;
}

export function genrankCategoryUrl(
  categoryKey: string,
  locale: GenRankLocale = "ko-kr",
): string {
  const cleanKey = categoryKey.trim();
  if (!cleanKey) throw new Error("categoryKey must not be empty");
  return `${GENRANK_SITE_ORIGIN}/${normalizeLocale(locale)}/c/${encodeURIComponent(cleanKey)}`;
}

export function genrankWeekCategoryUrl(
  weekStartOrIsoWeek: string,
  categoryKey: string,
  locale: GenRankLocale = "ko-kr",
): string {
  const cleanKey = categoryKey.trim();
  if (!cleanKey) throw new Error("categoryKey must not be empty");
  const isoWeek = weekStartToIsoWeek(weekStartOrIsoWeek);
  return `${GENRANK_SITE_ORIGIN}/${normalizeLocale(locale)}/w/${isoWeek}/c/${encodeURIComponent(cleanKey)}`;
}

export function genrankEntityUrl(
  entitySlug: string,
  locale: GenRankLocale = "ko-kr",
): string {
  const cleanSlug = entitySlug.trim();
  if (!cleanSlug) throw new Error("entitySlug must not be empty");
  return `${GENRANK_SITE_ORIGIN}/${normalizeLocale(locale)}/e/${encodeURIComponent(cleanSlug)}`;
}

export function genrankQuestionUrl(
  questionSlug: string,
  locale: GenRankLocale = "ko-kr",
): string {
  const cleanSlug = questionSlug.trim();
  if (!cleanSlug) throw new Error("questionSlug must not be empty");
  return `${GENRANK_SITE_ORIGIN}/${normalizeLocale(locale)}/q/${encodeURIComponent(cleanSlug)}`;
}

export function genrankSourcesUrl(locale: GenRankLocale = "ko-kr"): string {
  return `${GENRANK_SITE_ORIGIN}/${normalizeLocale(locale)}/sources`;
}
