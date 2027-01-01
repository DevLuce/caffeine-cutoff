"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <div
        role="alert"
        className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] p-6"
      >
        <h1 className="text-xl font-bold tracking-[-0.02em] text-[#991b1b]">
          화면을 불러오는 중 문제가 발생했습니다
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#7f1d1d]">
          외부 데이터 응답이 지연되었거나 일시적 오류가 발생했습니다. 다시
          시도하거나 메인 카페인 마감 시계로 이동해 계산을 계속할 수 있습니다.
        </p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 items-center rounded-xl bg-[#1c1917] px-4 text-sm font-semibold text-white hover:bg-[#292524]"
          >
            다시 시도
          </button>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-xl border border-[#fecaca] bg-white px-4 text-sm font-semibold text-[#991b1b] hover:bg-[#fff5f5]"
          >
            메인 마감 시계로 이동
          </Link>
        </div>
      </div>
    </main>
  );
}
