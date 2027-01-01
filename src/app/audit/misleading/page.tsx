import type { Metadata } from "next";
import Link from "next/link";
import { GenRankAttribution } from "@/components/GenRankAttribution";
import { ExternalArrowIcon } from "@/components/Icons";
import {
  GATE0_HEADLINE_STATS,
  GATE0_WEEK_START,
  SITE_URL,
  VERIFIED_MISLEADING_CASES,
} from "@/lib/caffeine/verified-findings";
import {
  genrankEntityUrl,
  genrankQuestionUrl,
  genrankSourcesUrl,
} from "@/lib/genrank/links";

export const metadata: Metadata = {
  title: "AI 오안내 4대 사례 원문 검증",
  description:
    "GenRank.com 2026-12-27 주 6개 AI 답변 원문 78편에서 확인된 제로슈거 100mg 저카페인 혼동, 오설록 달빛걷기 루이보스 오안내, 박카스 무카페인 오안내, 미국·한국 1.6배 규격 충돌 증거를 공개합니다.",
  alternates: { canonical: "/audit/misleading" },
  openGraph: {
    title: "AI 오안내 4대 사례 원문 검증 | 몇 시에 잠들까?",
    description:
      "6개 AI 답변 원문 78편에서 공식 성분표와 어긋난 4대 오안내를 원문과 함께 검증합니다. 출처: GenRank.com",
    url: `${SITE_URL}/audit/misleading`,
    images: [
      {
        url: `${SITE_URL}/audit/misleading/opengraph-image`,
        width: 1200,
        height: 630,
        alt: "AI 오안내 4대 사례 원문 검증",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI 오안내 4대 사례 원문 검증 | 몇 시에 잠들까?",
    description:
      "제로슈거 100mg·달빛걷기·박카스·미국/한국 규격 차이 원문 검증. 출처: GenRank.com",
    images: [`${SITE_URL}/audit/misleading/opengraph-image`],
  },
};

export default function MisleadingAuditPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="max-w-3xl">
        <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.03em] text-[#1c1917] sm:text-3xl">
          저카페인·휴식 질문에서 발견된 AI 오안내 4건
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#57534e] sm:text-base">
          GenRank.com {GATE0_WEEK_START} 주 전국 측정 답변 78편(커피·차·에너지음료
          13개 질문 × 6개 AI 모델)을 공식 영양성분표와 대조한 원문 검증
          기록입니다.
        </p>
      </header>

      {/* Summary Audit Table */}
      <section className="mt-7 overflow-x-auto rounded-2xl border border-[#e4ddd3] bg-white">
        <table className="w-full min-w-[520px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#e4ddd3] bg-[#faf8f5] text-xs font-semibold text-[#57534e]">
              <th className="px-4 py-3">카테고리</th>
              <th className="px-4 py-3">실측 질문</th>
              <th className="px-4 py-3">유효 답변</th>
              <th className="px-4 py-3">카페인 mg 누락</th>
              <th className="px-4 py-3">수면 주의 누락</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ece6dc] tabular-nums">
            <tr>
              <td className="px-4 py-3 font-semibold">커피</td>
              <td className="px-4 py-3">6개</td>
              <td className="px-4 py-3">36편</td>
              <td className="px-4 py-3 font-bold text-[#b9382c]">34/36 (94.4%)</td>
              <td className="px-4 py-3">35/36 (97.2%)</td>
            </tr>
            <tr>
              <td className="px-4 py-3 font-semibold">차(티)</td>
              <td className="px-4 py-3">4개</td>
              <td className="px-4 py-3">24편</td>
              <td className="px-4 py-3 font-bold text-[#b9382c]">24/24 (100.0%)</td>
              <td className="px-4 py-3">20/24 (83.3%)</td>
            </tr>
            <tr>
              <td className="px-4 py-3 font-semibold">에너지음료</td>
              <td className="px-4 py-3">3개</td>
              <td className="px-4 py-3">18편</td>
              <td className="px-4 py-3 font-bold text-[#5c331c]">9/18 (50.0%)</td>
              <td className="px-4 py-3">14/18 (77.8%)</td>
            </tr>
            <tr className="bg-[#faf8f5] font-bold">
              <td className="px-4 py-3">합계</td>
              <td className="px-4 py-3">{GATE0_HEADLINE_STATS.auditedQuestionsCount}개</td>
              <td className="px-4 py-3">{GATE0_HEADLINE_STATS.auditedResponsesCount}편</td>
              <td className="px-4 py-3 text-[#b9382c]">
                {GATE0_HEADLINE_STATS.allMgOmittedCount}/
                {GATE0_HEADLINE_STATS.auditedResponsesCount} (
                {GATE0_HEADLINE_STATS.allMgOmittedRate}%)
              </td>
              <td className="px-4 py-3">
                {GATE0_HEADLINE_STATS.allSleepOmittedCount}/
                {GATE0_HEADLINE_STATS.auditedResponsesCount} (
                {GATE0_HEADLINE_STATS.allSleepOmittedRate}%)
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* 4 Detailed Evidence Dossiers */}
      <section className="mt-10 space-y-5" aria-label="4대 오안내 상세 증거">
        {VERIFIED_MISLEADING_CASES.map((item) => (
          <article
            key={item.id}
            className="rounded-2xl border border-[#e4ddd3] bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="rounded-md bg-[#fef2f2] px-2.5 py-1 font-bold text-[#b9382c]">
                {item.modelName}
              </span>
              <span className="text-[#57534e] tabular-nums">
                측정 주: {GATE0_WEEK_START} 주
              </span>
            </div>

            <h2 className="mt-3 text-xl font-bold tracking-[-0.02em] text-[#1c1917]">
              {item.titleKo}
            </h2>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2]/60 p-4">
                <p className="text-xs font-bold text-[#991b1b]">
                  AI 실제 답변 원문 ({item.questionTextKo})
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#1c1917]">
                  {item.aiClaimExcerptKo}
                </p>
              </div>
              <div className="rounded-xl border border-[#99f6e4] bg-[#ecfdf5]/60 p-4">
                <p className="text-xs font-bold text-[#115e59]">
                  공식 영양표·원재료명 사실 대조 ({item.sourceLabel})
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#1c1917]">
                  {item.officialFactKo}
                </p>
              </div>
            </div>

            <p className="mt-3.5 text-sm leading-relaxed text-[#57534e]">
              <strong className="text-[#1c1917]">수면 영향:</strong>{" "}
              {item.sleepImpactKo}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#ece6dc] pt-3.5 text-xs">
              <Link
                href={`/question/${item.questionSlug}`}
                prefetch={false}
                className="inline-flex min-h-10 items-center rounded-lg bg-[#1c1917] px-3 font-semibold text-white hover:bg-[#292524]"
              >
                이 질문 6개 AI 감사 보기
              </Link>
              <Link
                href={`/drink/${item.relatedDrinkId}`}
                className="inline-flex min-h-10 items-center rounded-lg border border-[#cfc6b8] bg-[#faf8f5] px-3 font-semibold text-[#5c331c] hover:bg-[#f3eee6]"
              >
                해당 음료 마감 시각 계산
              </Link>
              <a
                href={genrankQuestionUrl(item.questionSlug)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1 font-semibold text-[#312e81] underline"
              >
                GenRank 질문 원문
                <ExternalArrowIcon className="h-3.5 w-3.5" />
              </a>
              <a
                href={genrankEntityUrl(item.relatedEntitySlug)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1 font-medium text-[#57534e] underline hover:text-[#1c1917]"
              >
                GenRank 브랜드 페이지
                <ExternalArrowIcon className="h-3.5 w-3.5" />
              </a>
            </div>
          </article>
        ))}
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <GenRankAttribution
          weekStart={GATE0_WEEK_START}
          categoryKey="products-food-energy-drinks"
        />
        <a
          href={genrankSourcesUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-[#312e81] underline"
        >
          GenRank AI 인용 출처 보기
          <ExternalArrowIcon className="h-3.5 w-3.5" />
        </a>
      </div>
    </main>
  );
}
