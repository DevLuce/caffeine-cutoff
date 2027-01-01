import Link from "next/link";
import { CupClockMark } from "@/components/Icons";

const NAV_ITEMS = [
  { href: "/", label: "마감 시계", prefetch: true },
  { href: "/audit/misleading", label: "AI 오안내", prefetch: true },
  { href: "/weekly", label: "주간 변동", prefetch: false },
  { href: "/category/products-food-coffee", label: "카테고리", prefetch: false },
  { href: "/about", label: "근거·공식", prefetch: true },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-[#e4ddd3] bg-[#faf8f5]/95">
      <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-2.5">
        <Link
          href="/"
          className="inline-flex min-h-10 shrink-0 items-center gap-2 text-[#1c1917] no-underline hover:opacity-85"
        >
          <CupClockMark className="h-6 w-6 shrink-0 text-[#5c331c]" />
          <span className="whitespace-nowrap text-[16px] font-bold tracking-[-0.02em] sm:text-[17px]">
            몇 시에 잠들까?
          </span>
        </Link>

        <nav
          aria-label="주요 메뉴"
          className="-mx-1 flex items-center gap-0.5 overflow-x-auto px-1 [scrollbar-width:none] sm:mx-0 sm:gap-1.5 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={item.prefetch}
              className="inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-lg px-1.5 text-[11px] font-semibold text-[#57534e] transition-colors hover:bg-[#f3eee6] hover:text-[#1c1917] min-[360px]:px-2 min-[360px]:text-xs sm:min-h-11 sm:px-2.5 sm:text-sm"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
