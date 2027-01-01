import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-[#e4ddd3] bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#1c1917]">
          요청한 음료나 질문 페이지를 찾지 못했습니다
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#57534e]">
          주소가 변경되었거나 아직 측정 목록에 없는 항목입니다. 메인 카페인 마감
          시계 또는 오후 4시 통과 음료표에서 다시 찾아보세요.
        </p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-xl bg-[#1c1917] px-4 text-sm font-semibold text-white hover:bg-[#292524]"
          >
            카페인 마감 시계로 돌아가기
          </Link>
          <Link
            href="/cutoff/16-00"
            className="inline-flex min-h-11 items-center rounded-xl border border-[#cfc6b8] bg-[#faf8f5] px-4 text-sm font-semibold text-[#1c1917] hover:bg-[#f3eee6]"
          >
            오후 4시 통과 음료표 보기
          </Link>
        </div>
      </div>
    </main>
  );
}
