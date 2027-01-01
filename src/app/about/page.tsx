import type { Metadata } from "next";
import Link from "next/link";
import { GenRankAttribution } from "@/components/GenRankAttribution";
import { GATE0_WEEK_START, SITE_URL } from "@/lib/caffeine/verified-findings";

export const metadata: Metadata = {
  title: "약동학 반감기 공식 · 식약처 기준 · GenRank API 연동",
  description:
    "몇 시에 잠들까?의 카페인 1차 반감기 모델, 수면 경계선 50mg 근거, 식약처 1일 최대 권고량, GenRank API v2 주간 캐시 구조를 설명합니다.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "약동학 반감기 공식 · 식약처 기준 · GenRank API 연동 | 몇 시에 잠들까?",
    description:
      "1차 약동학 반감기 모델, 식약처 권고량, GenRank API v2 주간 캐시와 쿼터 보호 구조 안내.",
    url: `${SITE_URL}/about`,
    images: [
      {
        url: `${SITE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: "몇 시에 잠들까? 약동학 공식과 데이터 출처",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "약동학 반감기 공식 · 식약처 기준 | 몇 시에 잠들까?",
    description:
      "1차 반감기 모델과 식약처·GenRank API v2 출처 안내.",
    images: [`${SITE_URL}/opengraph-image`],
  },
};

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <header>
        <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.03em] text-[#1c1917] sm:text-3xl">
          약동학 반감기 공식과 데이터 출처
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#57534e] sm:text-base">
          추측이나 임의 점수 대신 1차 지수 감쇠 모델, 식약처·브랜드 공식
          영양표, 그리고 GenRank.com 주간 전국 측정 API v2 원문만 사용합니다.
        </p>
      </header>

      <div className="mt-8 space-y-6">
        <section className="rounded-2xl border border-[#e4ddd3] bg-white p-5 sm:p-6">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-[#1c1917]">
            1차 약동학 반감기 모델
          </h2>
          <p className="mt-2 font-mono text-sm text-[#312e81]">
            C(t) = Σ C_i × 0.5^((t - t_i) / t_(1/2))
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#57534e]">
            <li>
              <strong className="text-[#1c1917]">민감도 3단계:</strong> 빠름
              4시간 · 표준 5시간(성인 평균) · 민감 7시간.
            </li>
            <li>
              <strong className="text-[#1c1917]">수면 경계선 50mg:</strong> 취침
              시각 체내 잔류 카페인이 50mg을 초과하면 입면 지연 및 깊은 수면
              감소 가능성이 커지는 보수적 경계선으로 적용했습니다.
            </li>
            <li>
              <strong className="text-[#1c1917]">식약처 1일 최대 권고량:</strong>{" "}
              성인 400mg · 임산부 300mg · 청소년 체중 1kg당 2.5mg 이하.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#e4ddd3] bg-white p-5 sm:p-6">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-[#1c1917]">
            GenRank.com API v2 연동 및 주간 자동 갱신
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#57534e]">
            <li>
              호출 경로:{" "}
              <code className="rounded bg-[#f3eee6] px-1.5 py-0.5 text-xs text-[#1c1917]">
                /api/v2/runs
              </code>
              ,{" "}
              <code className="rounded bg-[#f3eee6] px-1.5 py-0.5 text-xs text-[#1c1917]">
                /api/v2/categories
              </code>
              ,{" "}
              <code className="rounded bg-[#f3eee6] px-1.5 py-0.5 text-xs text-[#1c1917]">
                /api/v2/categories/&#123;key&#125;/questions
              </code>
              ,{" "}
              <code className="rounded bg-[#f3eee6] px-1.5 py-0.5 text-xs text-[#1c1917]">
                /api/v2/categories/&#123;key&#125;/rankings
              </code>
              ,{" "}
              <code className="rounded bg-[#f3eee6] px-1.5 py-0.5 text-xs text-[#1c1917]">
                /api/v2/questions/&#123;slug&#125;/results
              </code>
            </li>
            <li>
              캐시 정책: <code className="text-xs">runs</code> 6시간, 카테고리·질문·원문
              결과 24시간 서버 캐시 + <code className="text-xs">week_start</code> 키
              분리로 새 측정 주 발행 시 자동 갱신.
            </li>
            <li>
              안정성: <code className="text-xs">ETag</code> /{" "}
              <code className="text-xs">If-None-Match</code> 304 재검증, 일일 쿼터 가드,
              API 장애 시 스테일 캐시 및 공식 영양표 로컬 계산기 폴백 지원.
            </li>
          </ul>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-xl bg-[#1c1917] px-4 text-sm font-semibold text-white hover:bg-[#292524]"
          >
            카페인 마감 시계로 돌아가기
          </Link>
          <Link
            href="/audit/misleading"
            className="inline-flex min-h-11 items-center rounded-xl border border-[#cfc6b8] bg-white px-4 text-sm font-semibold text-[#1c1917] hover:bg-[#f3eee6]"
          >
            AI 오안내 4대 사례 보기
          </Link>
        </div>

        <GenRankAttribution
          weekStart={GATE0_WEEK_START}
          categoryKey="products-food-coffee"
        />
      </div>
    </main>
  );
}
