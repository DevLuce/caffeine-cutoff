import Link from "next/link";
import { ExternalArrowIcon } from "@/components/Icons";
import { GATE0_ISO_WEEK, GATE0_WEEK_START } from "@/lib/caffeine/verified-findings";
import {
  genrankCategoryUrl,
  genrankSourcesUrl,
  genrankWeekCategoryUrl,
} from "@/lib/genrank/links";

export function SiteFooter({ weekStart = GATE0_WEEK_START }: { weekStart?: string }) {
  return (
    <footer className="mt-16 border-t border-[#e4ddd3] bg-[#f3eee6]/70">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="text-base font-bold tracking-[-0.02em] text-[#1c1917]">
              몇 시에 잠들까?
            </p>
            <p className="mt-2 max-w-[44ch] text-sm leading-relaxed text-[#57534e]">
              AI가 추천한 커피·차·에너지음료를 지금 마셨을 때 내 취침 시각에
              체내에 남는 카페인 양과 마감 시각을 약동학 1차 반감기 공식으로
              계산합니다.
            </p>
            <p className="mt-4 text-sm font-semibold text-[#1c1917]">
              출처:{" "}
              <a
                href={genrankCategoryUrl("products-food-coffee")}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[#b07443] hover:text-[#5c331c]"
              >
                GenRank.com
              </a>{" "}
              <span className="font-normal text-[#57534e] tabular-nums">
                ({weekStart} 주 · {GATE0_ISO_WEEK})
              </span>
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#57534e]">
              GenRank.com 원문 링크
            </p>
            <ul className="mt-2.5 space-y-1.5 text-sm">
              <li>
                <a
                  href={genrankWeekCategoryUrl(weekStart, "products-food-coffee")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1 text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                >
                  커피 ({weekStart} 주)
                  <ExternalArrowIcon className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={genrankCategoryUrl("products-food-tea")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1 text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                >
                  차(티) 카테고리
                  <ExternalArrowIcon className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={genrankCategoryUrl("products-food-energy-drinks")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1 text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                >
                  에너지·스포츠 음료
                  <ExternalArrowIcon className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={genrankCategoryUrl("places-cafes")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1 text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                >
                  카페 및 베이커리
                  <ExternalArrowIcon className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={genrankSourcesUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1 text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                >
                  AI 인용 출처 목록
                  <ExternalArrowIcon className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#57534e]">탐색</p>
            <ul className="mt-2.5 space-y-1.5 text-sm">
              <li>
                <Link
                  href="/audit/misleading"
                  className="inline-flex min-h-9 items-center text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                >
                  AI 오안내 4대 사례 검증
                </Link>
              </li>
              <li>
                <Link
                  href="/weekly"
                  prefetch={false}
                  className="inline-flex min-h-9 items-center text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                >
                  주간 추천 교체 타임라인
                </Link>
              </li>
              <li>
                <Link
                  href="/cutoff/16-00"
                  className="inline-flex min-h-9 items-center text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                >
                  오후 4시 마감 통과 음료표
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="inline-flex min-h-9 items-center text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                >
                  약동학 공식 · 식약처 기준
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <p className="mt-8 border-t border-[#e4ddd3] pt-5 text-xs leading-relaxed text-[#57534e]">
          카페인 함량은 식약처 식품영양성분DB 및 각 브랜드 공식 영양표 기준이며,
          매장 추출 편차와 개인 대사 속도(CYP1A2 유전형·복용 약물 등)에 따라
          실제 수면 영향은 달라질 수 있습니다. 의학적 진단이나 처방을 대체하지
          않습니다.
        </p>
      </div>
    </footer>
  );
}
