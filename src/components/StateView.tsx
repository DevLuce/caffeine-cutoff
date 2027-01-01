import Link from "next/link";

export type ExplicitUiState = "slow" | "empty" | "error";

export interface StateViewProps {
  state: ExplicitUiState;
  resetHref?: string;
  contextLabel?: string;
}

export function StateView({
  state,
  resetHref = "/",
  contextLabel = "GenRank.com 주간 추천 데이터",
}: StateViewProps) {
  if (state === "slow") {
    return (
      <section
        aria-live="polite"
        className="rounded-2xl border border-[#e4ddd3] bg-white p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="text-lg font-bold tracking-[-0.02em] text-[#1c1917]">
              {contextLabel} 응답이 평소보다 느립니다
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#57534e]">
              외부 서버 응답을 기다리는 중입니다. 아래 공식 영양표 기반 카페인
              마감 시계는 네트워크 지연과 무관하게 지금 바로 계산할 수 있습니다.
            </p>
          </div>
          <Link
            href={resetHref}
            className="inline-flex min-h-11 items-center rounded-xl border border-[#cfc6b8] bg-[#faf8f5] px-4 text-sm font-semibold text-[#1c1917] hover:bg-[#f3eee6]"
          >
            캐시된 측정으로 바로 보기
          </Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3" aria-hidden="true">
          <div className="h-16 animate-pulse rounded-xl bg-[#f3eee6]" />
          <div className="h-16 animate-pulse rounded-xl bg-[#f3eee6]" />
          <div className="h-16 animate-pulse rounded-xl bg-[#f3eee6]" />
        </div>
      </section>
    );
  }

  if (state === "empty") {
    return (
      <section
        aria-live="polite"
        className="rounded-2xl border border-[#e4ddd3] bg-white p-5 sm:p-6"
      >
        <h2 className="text-lg font-bold tracking-[-0.02em] text-[#1c1917]">
          조건에 맞는 안전한 카페인 음료가 아직 없습니다
        </h2>
        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#57534e]">
          이미 누적된 카페인이 많거나 취침 시각이 가까워 선택 조건을 통과하는
          음료가 비어 있습니다. 취침 시각을 늦추거나 카페인 0mg 허브티·디카페인
          목록으로 전환해 보세요.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link
            href="/?drink=osulloc-chamomile-blend"
            className="inline-flex min-h-11 items-center rounded-xl bg-[#0f766e] px-4 text-sm font-semibold text-white hover:bg-[#115e59]"
          >
            카페인 0mg 허브티로 계산하기
          </Link>
          <Link
            href={resetHref}
            className="inline-flex min-h-11 items-center rounded-xl border border-[#cfc6b8] bg-[#faf8f5] px-4 text-sm font-semibold text-[#1c1917] hover:bg-[#f3eee6]"
          >
            기본 조건으로 되돌리기
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section
      role="alert"
      className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] p-5 sm:p-6"
    >
      <h2 className="text-lg font-bold tracking-[-0.02em] text-[#991b1b]">
        {contextLabel}를 일시적으로 불러오지 못했습니다
      </h2>
      <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#7f1d1d]">
        GenRank API 응답 한도 또는 일시적 연결 장애로 최신 원문을 갱신하지
        못했습니다. 식약처·브랜드 공식 영양표로 검증된 40종 카페인 마감 시계는
        오프라인에서도 정상 동작합니다.
      </p>
      <div className="mt-4 flex flex-wrap gap-2.5">
        <Link
          href={resetHref}
          className="inline-flex min-h-11 items-center rounded-xl bg-[#1c1917] px-4 text-sm font-semibold text-white hover:bg-[#292524]"
        >
          다시 불러오기
        </Link>
        <Link
          href="/cutoff/16-00"
          className="inline-flex min-h-11 items-center rounded-xl border border-[#fecaca] bg-white px-4 text-sm font-semibold text-[#991b1b] hover:bg-[#fff5f5]"
        >
          오후 4시 안전 음료표 보기
        </Link>
      </div>
    </section>
  );
}
