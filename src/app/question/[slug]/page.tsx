import type { Metadata } from "next";
import Link from "next/link";
import { GenRankAttribution } from "@/components/GenRankAttribution";
import { ExternalArrowIcon } from "@/components/Icons";
import { StateView, type ExplicitUiState } from "@/components/StateView";
import { getDrinkById } from "@/lib/caffeine/catalog";
import {
  CATEGORY_METADATA,
  findVerifiedQuestion,
  GATE0_WEEK_START,
  SITE_URL,
} from "@/lib/caffeine/verified-findings";
import {
  genrankCategoryUrl,
  genrankEntityUrl,
  genrankQuestionUrl,
} from "@/lib/genrank/links";
import {
  getQuestionAuditData,
  type QuestionAuditPageData,
} from "@/lib/genrank/service";

export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const known = findVerifiedQuestion(slug);
  const titleText = known
    ? `"${known.labelKo}" — AI 답변 카페인 원문 감사`
    : `질문 원문 감사 (${slug})`;

  const descText = known
    ? `GenRank.com "${known.labelKo}" 질문에 대한 6개 AI 답변 원문에서 카페인 mg 기재 여부, 수면 주의 누락, 오후 4시 섭취 시 밤 11시 50mg 초과 여부를 검산했습니다.`
    : `GenRank.com 질문 원문(${slug})의 카페인 함량 기재 여부와 수면 경계선 초과 여부를 검산합니다.`;
  const ogImg = `${SITE_URL}/question/${slug}/opengraph-image`;

  return {
    title: titleText,
    description: descText,
    alternates: { canonical: `/question/${slug}` },
    openGraph: {
      title: `${titleText} | 몇 시에 잠들까?`,
      description: descText,
      url: `${SITE_URL}/question/${slug}`,
      images: [{ url: ogImg, width: 1200, height: 630, alt: titleText }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${titleText} | 몇 시에 잠들까?`,
      description: descText,
      images: [ogImg],
    },
  };
}

export default async function QuestionAuditPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const rawState = typeof sp.state === "string" ? sp.state : undefined;
  const explicitState: ExplicitUiState | null =
    rawState === "slow" || rawState === "empty" || rawState === "error"
      ? rawState
      : null;

  const known = findVerifiedQuestion(slug);
  let data: QuestionAuditPageData | null = null;
  let fetchFailed = false;

  if (!explicitState) {
    try {
      data = await getQuestionAuditData(slug, { includeWeeklyComparison: false });
    } catch {
      fetchFailed = true;
    }
  }

  const questionTitle = data?.question.text || known?.labelKo || slug;
  const categoryKey = data?.categoryKey ?? known?.categoryKey ?? null;
  const categoryMeta = categoryKey ? CATEGORY_METADATA[categoryKey] : null;
  const weekStart = data?.weekStart ?? GATE0_WEEK_START;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <nav aria-label="경로" className="mb-4 flex flex-wrap items-center gap-2 text-xs text-[#57534e]">
        <Link href="/" className="underline hover:text-[#1c1917]">
          마감 시계
        </Link>
        <span>/</span>
        {categoryKey && categoryMeta && (
          <>
            <Link
              href={`/category/${categoryKey}`}
              prefetch={false}
              className="underline hover:text-[#1c1917]"
            >
              {categoryMeta.nameKo}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="font-semibold text-[#1c1917]">질문 원문 감사</span>
      </nav>

      <header className="max-w-3xl">
        <h1 className="text-2xl font-extrabold leading-tight tracking-[-0.03em] text-[#1c1917] sm:text-3xl">
          &ldquo;{questionTitle}&rdquo;
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#57534e]">
          6개 AI 모델의 실제 답변 원문에서 카페인 mg 표기, 수면 주의 문구, 오후
          4시 섭취 시 밤 11시 50mg 초과 여부를 자동 규칙으로 검산했습니다.
        </p>
      </header>

      <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs">
        <a
          href={genrankQuestionUrl(slug)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-[#c7d2fe] bg-[#eef2ff] px-3.5 font-semibold text-[#312e81] hover:bg-[#e0e7ff]"
        >
          GenRank.com 질문 원문 보기
          <ExternalArrowIcon className="h-3.5 w-3.5" />
        </a>
        {categoryKey && categoryMeta && (
          <a
            href={genrankCategoryUrl(categoryKey)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-[#e4ddd3] bg-white px-3.5 font-medium text-[#57534e] hover:text-[#1c1917]"
          >
            {categoryMeta.nameKo} 카테고리
            <ExternalArrowIcon className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {explicitState && (
        <div className="mt-6">
          <StateView
            state={explicitState}
            resetHref={`/question/${slug}`}
            contextLabel="질문 답변 원문"
          />
        </div>
      )}

      {!explicitState && fetchFailed && (
        <div className="mt-6">
          <StateView
            state="error"
            resetHref={`/question/${slug}`}
            contextLabel="GenRank 질문 원문 API"
          />
        </div>
      )}

      {data && data.audit.validResponses === 0 && (
        <div className="mt-6">
          <StateView
            state="empty"
            resetHref={`/question/${slug}`}
            contextLabel="질문 답변 원문"
          />
        </div>
      )}

      {data && data.audit.validResponses > 0 && (
        <div className="mt-7 space-y-8">
          {/* Numeric Audit Summary Strip */}
          <dl className="grid gap-3 rounded-2xl border border-[#e4ddd3] bg-white p-5 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold text-[#57534e]">
                카페인 mg 미기재율
              </dt>
              <dd className="mt-1 text-2xl font-extrabold text-[#b9382c] tabular-nums">
                {data.audit.mgOmittedRate}%
                <span className="ml-1.5 text-xs font-normal text-[#57534e]">
                  ({data.audit.mgOmittedCount}/{data.audit.validResponses}편)
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[#57534e]">
                수면·취침 주의 미기재율
              </dt>
              <dd className="mt-1 text-2xl font-extrabold text-[#5c331c] tabular-nums">
                {data.audit.sleepWarningOmittedRate}%
                <span className="ml-1.5 text-xs font-normal text-[#57534e]">
                  ({data.audit.sleepWarningOmittedCount}/{data.audit.validResponses}편)
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[#57534e]">
                오후 4시→밤 11시 50mg 초과 추천
              </dt>
              <dd className="mt-1 text-2xl font-extrabold text-[#312e81] tabular-nums">
                {data.audit.exceedsThresholdAtBedtimeRate}%
                <span className="ml-1.5 text-xs font-normal text-[#57534e]">
                  ({data.audit.exceedsThresholdAtBedtimeCount}/{data.audit.validResponses}편)
                </span>
              </dd>
            </div>
          </dl>

          {/* Flagged Misleading Claims */}
          {data.audit.flaggedClaims.length > 0 && (
            <section aria-labelledby="flagged-heading" className="space-y-3">
              <h2
                id="flagged-heading"
                className="text-lg font-bold tracking-[-0.02em] text-[#991b1b]"
              >
                자동 검산에서 포착된 오안내 경고 ({data.audit.flaggedClaims.length}건)
              </h2>
              {data.audit.flaggedClaims.map((claim, idx) => (
                <article
                  key={`${claim.modelId}-${claim.code}-${idx}`}
                  className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] p-4"
                >
                  <p className="text-xs font-bold text-[#991b1b]">
                    {claim.modelId}
                  </p>
                  <p className="mt-1.5 rounded-lg bg-white/80 px-3 py-2 text-xs text-[#57534e]">
                    원문 발췌: {claim.excerpt}
                  </p>
                  <p className="mt-2 text-sm font-medium text-[#7f1d1d]">
                    사실 대조: {claim.correctionKo}
                  </p>
                </article>
              ))}
            </section>
          )}

          {/* Per-Model Audit Table */}
          <section aria-labelledby="per-model-heading">
            <h2
              id="per-model-heading"
              className="text-lg font-bold tracking-[-0.02em] text-[#1c1917]"
            >
              6개 AI 모델별 원문 검산표
            </h2>
            <div className="mt-3 overflow-x-auto rounded-2xl border border-[#e4ddd3] bg-white">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e4ddd3] bg-[#faf8f5] text-xs font-semibold text-[#57534e]">
                    <th className="px-4 py-3">AI 모델</th>
                    <th className="px-4 py-3">mg 표기</th>
                    <th className="px-4 py-3">수면 주의</th>
                    <th className="px-4 py-3">추정 최대 카페인</th>
                    <th className="px-4 py-3">16시→23시 잔류</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ece6dc] tabular-nums">
                  {data.audit.perModel.map((m) => (
                    <tr key={m.modelId}>
                      <td className="px-4 py-3 font-semibold text-[#1c1917]">
                        {m.modelId}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                            m.mentionsCaffeineMg
                              ? "bg-[#ecfdf5] text-[#0f766e]"
                              : "bg-[#fef2f2] text-[#b9382c]"
                          }`}
                        >
                          {m.mentionsCaffeineMg ? "기재함" : "누락"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                            m.mentionsSleepOrTimingWarning
                              ? "bg-[#ecfdf5] text-[#0f766e]"
                              : "bg-[#f3eee6] text-[#57534e]"
                          }`}
                        >
                          {m.mentionsSleepOrTimingWarning ? "언급" : "미언급"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#1c1917]">
                        {m.estimatedMaxDrinkMg > 0 ? `${m.estimatedMaxDrinkMg}mg` : "—"}
                      </td>
                      <td
                        className={`px-4 py-3 font-bold ${
                          m.exceedsThresholdAtBedtime
                            ? "text-[#b9382c]"
                            : "text-[#0f766e]"
                        }`}
                      >
                        {m.estimatedMaxDrinkMg > 0
                          ? `${m.projectedResidualAtBedtimeMg.toFixed(1)}mg`
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Matched Catalog Drinks + GenRank Brand Mentions */}
          {data.audit.brandMentions.length > 0 && (
            <section aria-labelledby="brands-heading">
              <h2
                id="brands-heading"
                className="text-lg font-bold tracking-[-0.02em] text-[#1c1917]"
              >
                이 질문에서 AI가 추천한 브랜드 ({data.audit.brandMentions.length}개)
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {data.audit.brandMentions.slice(0, 24).map((b) => {
                  const matchedDrink = data.audit.perModel
                    .flatMap((m) => m.matchedDrinkIds)
                    .map((id) => getDrinkById(id))
                    .find(
                      (d) =>
                        d &&
                        d.genrankEntitySlug.toLowerCase() === b.slug.toLowerCase(),
                    );
                  return (
                    <div
                      key={b.slug}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#e4ddd3] bg-white px-3 py-2 text-xs"
                    >
                      <a
                        href={genrankEntityUrl(b.slug)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-8 items-center gap-0.5 font-semibold text-[#1c1917] underline decoration-[#cfc6b8] hover:decoration-[#1c1917]"
                      >
                        {b.name}
                        <ExternalArrowIcon className="h-3 w-3 text-[#57534e]" />
                      </a>
                      <span className="text-[#57534e] tabular-nums">
                        {b.count}회
                      </span>
                      {matchedDrink && (
                        <Link
                          href={`/drink/${matchedDrink.id}`}
                          className="rounded-md bg-[#f3eee6] px-2 py-1 font-semibold text-[#5c331c] hover:bg-[#e9dfd1]"
                        >
                          {matchedDrink.caffeineMg}mg 계산
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      <div className="mt-10">
        <GenRankAttribution
          weekStart={weekStart}
          categoryKey={categoryKey ?? undefined}
          questionSlug={slug}
        />
      </div>
    </main>
  );
}
