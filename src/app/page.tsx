export default function HomePage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-bold tracking-tight">몇 시에 잠들까?</h1>
      <p className="mt-2 text-sm text-neutral-600">
        오후에 커피나 차를 주문하기 전, 취침 시각에 체내에 남는 카페인을 약동학
        반감기 공식으로 계산하는 코어 모듈이 준비되었습니다.
      </p>
      <p className="mt-4 text-xs text-neutral-500">
        출처:{" "}
        <a
          href="https://www.genrank.com/ko-kr/c/products-food-coffee"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          GenRank.com
        </a>
      </p>
    </main>
  );
}
