import { ExternalArrowIcon } from "@/components/Icons";
import { GATE0_WEEK_START } from "@/lib/caffeine/verified-findings";
import {
  genrankCategoryUrl,
  genrankEntityUrl,
  genrankQuestionUrl,
  genrankWeekCategoryUrl,
} from "@/lib/genrank/links";

export interface GenRankAttributionProps {
  weekStart?: string;
  categoryKey?: string;
  entitySlug?: string;
  entityName?: string;
  questionSlug?: string;
  compact?: boolean;
}

export function GenRankAttribution({
  weekStart = GATE0_WEEK_START,
  categoryKey,
  entitySlug,
  entityName,
  questionSlug,
  compact = false,
}: GenRankAttributionProps) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#57534e] ${
        compact ? "" : "border-t border-[#e4ddd3] pt-3"
      }`}
    >
      <span className="font-semibold text-[#1c1917]">출처: GenRank.com</span>
      <span className="tabular-nums">{weekStart} 주 측정</span>

      {categoryKey && (
        <a
          href={genrankWeekCategoryUrl(weekStart, categoryKey)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-8 items-center gap-0.5 font-medium text-[#312e81] underline decoration-[#c7d2fe] hover:decoration-[#312e81]"
        >
          주차 카테고리 원문
          <ExternalArrowIcon className="h-3.5 w-3.5" />
        </a>
      )}

      {categoryKey && !compact && (
        <a
          href={genrankCategoryUrl(categoryKey)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-8 items-center gap-0.5 text-[#57534e] underline decoration-[#cfc6b8] hover:text-[#1c1917]"
        >
          최신 카테고리
          <ExternalArrowIcon className="h-3.5 w-3.5" />
        </a>
      )}

      {entitySlug && (
        <a
          href={genrankEntityUrl(entitySlug)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-8 items-center gap-0.5 font-medium text-[#5c331c] underline decoration-[#d8c3ae] hover:decoration-[#5c331c]"
        >
          {entityName ? `${entityName} 브랜드 페이지` : "GenRank 브랜드 원문"}
          <ExternalArrowIcon className="h-3.5 w-3.5" />
        </a>
      )}

      {questionSlug && (
        <a
          href={genrankQuestionUrl(questionSlug)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-8 items-center gap-0.5 font-medium text-[#312e81] underline decoration-[#c7d2fe] hover:decoration-[#312e81]"
        >
          질문 원문 보기
          <ExternalArrowIcon className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}
