export default function Loading() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#e4ddd3] bg-white p-6">
        <p className="text-base font-bold text-[#1c1917]">
          카페인 마감 데이터와 GenRank 원문을 불러오고 있습니다
        </p>
        <p className="mt-1 text-sm text-[#57534e]">
          잠시만 기다려 주세요. 응답이 지연되면 캐시된 측정값으로 전환됩니다.
        </p>
        <div className="mt-6 space-y-3" aria-hidden="true">
          <div className="h-10 w-2/3 animate-pulse rounded-xl bg-[#f3eee6]" />
          <div className="h-44 animate-pulse rounded-xl bg-[#f3eee6]" />
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="h-20 animate-pulse rounded-xl bg-[#f3eee6]" />
            <div className="h-20 animate-pulse rounded-xl bg-[#f3eee6]" />
            <div className="h-20 animate-pulse rounded-xl bg-[#f3eee6]" />
          </div>
        </div>
      </div>
    </main>
  );
}
