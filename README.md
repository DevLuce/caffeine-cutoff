# 몇 시에 잠들까? (Caffeine Cutoff Clock)

오후 3~5시 카페 키오스크나 책상 앞에서 *"지금 AI가 추천한 이 커피·차·에너지음료를 마시면 오늘 밤 11시에 잠들 수 있을까?"* 망설이는 직장인·학생을 위한 개인 카페인 수면 마감 시계입니다.

실시간 **GenRank.com API v2** 응답(6개 AI 모델별 실제 추천 음료·원문)과 식품의약품안전처·브랜드 공식 40종 카페인 DB, 1차 약동학 반감기 공식($C(t) = \sum C_i \cdot 0.5^{(t-t_i)/t_{1/2}}$)을 결합해 오늘 밤 취침 시각 체내 잔류량(mg), 6개 AI 모델별 수면 위험 성적표, AI 답변 붙여넣기 즉시 검수까지 한 화면에서 계산합니다.

- 라이브 서비스: https://caffeine-cutoff.vercel.app
- 출처: [GenRank.com](https://www.genrank.com/ko-kr/c/products-food-coffee) (`2026-12-27` 주 전국 측정) · 식품의약품안전처 식품영양성분DB · 각 브랜드 공식 영양성분표

---

## 실제 화면 (데스크톱 1440px · 모바일 390×844 · 1080×1350 경고장 PNG)

![데스크톱 1440px 첫 화면: GenRank AI 추천 칩, 투명 컵 수위, 밤 11시 잔류량 판정, 안전 대안 교체](docs/screenshots/desktop-home.jpg)

| 모바일 첫 화면 (`390×844`) | 클라이언트 생성 경고장 카드 (`1080×1350 PNG`) |
|---|---|
| ![모바일 390x844 첫 화면](docs/screenshots/mobile-390.jpg) | ![경고장 PNG 카드](docs/screenshots/warning-card.jpg) |

---

## 디자인 시스템 및 모바일 반응형 실측 (`src/app/globals.css`)

오후 카페 테이블 위 투명 컵과 자정 수면 경계선(`50mg`)이라는 도메인 색조를 기준으로 종이 크림 지면(`#faf8f5`), 먹색 본문(`#1c1917`), 에스프레소(`#5c331c`), 미드나잇 인디고(`#1e293b`/`#312e81`), 안전 에메랄드(`#0f766e`), 초과 경고 코랄(`#b9382c`)만 사용했습니다. 보라·파란 그라데이션, 이모지 아이콘, 한쪽 색 띠 카드, 유리 질감 장식은 사용하지 않았습니다.

```css
/* src/app/globals.css — 색상 토큰 및 반응형 브레이크포인트 규칙 */
:root {
  --bg-cream: #faf8f5;       --bg-surface: #ffffff;   --bg-linen: #f3eee6;
  --ink-primary: #1c1917;    --ink-secondary: #57534e; --border-hairline: #e4ddd3;
  --midnight: #1e293b;       --midnight-accent: #312e81;
  --safe: #0f766e;           --danger: #b9382c;        --espresso: #5c331c;
}
html { font-family: "Pretendard Variable", "Pretendard", -apple-system, "Apple SD Gothic Neo", sans-serif; }
.cc-verdict-grid { display: grid; grid-template-columns: 204px minmax(0, 1fr); gap: 24px; }
.cc-pick-grid    { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; }
.cc-controls-grid{ display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
@media (max-width: 1023px) { .cc-pick-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } .cc-controls-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 639px)  { .cc-verdict-grid { grid-template-columns: 1fr; } .cc-pick-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .cc-controls-grid { grid-template-columns: 1fr; } }
@media (max-width: 379px)  { .cc-shell { padding: 12px 10px 28px; } }
```

실제 프로덕션 서버(`next start`)를 `390×844` 및 `320×568` 뷰포트에서 측정한 배치 수치입니다.

| 측정 항목 | 실측 결과 |
|---|---|
| 가로 넘침 (`1440px` / `390px` / `320px`) | `0px` / `0px` / `0px` |
| `390×844` 상단 배치 (`y` 좌표) | 제목 `117px`(20px 굵기 800) → AI 추천 칩 `243px` → 투명 컵·밤 11시 잔류 판정 → 주요 CTA 버튼 `748px`(높이 `44px`) |
| 숫자 정렬·줄바꿈 | `font-variant-numeric: tabular-nums`, `word-break: keep-all`, `prefers-reduced-motion` 대응 |
| 콘솔·네트워크 오류 | `0건` |

---

## 실제 GenRank.com 답변 원문 78편 실측 결과 (`2026-12-27` 주)

커피(`products-food-coffee`), 차(`products-food-tea`), 에너지음료(`products-food-energy-drinks`), 카페(`places-cafes`) 4개 카테고리의 핵심 13개 질문 × 6개 AI 모델(`Claude Haiku 5.5`, `Gemini 3.5 Flash-Lite`, `GPT-6 Luna`, `Google AI Overviews`, `Naver AI Tab`, `Naver AI Briefing`) 답변 원문 78편을 전수 검산했습니다.

1. **커피·차 답변 `96.7%`(58/60편) 카페인 `mg` 누락:** 일반 커피 30편과 차 24편만 보면 함량 표기율은 `0%`입니다.
2. **오후 4시 섭취 시 밤 11시 `50mg` 초과 `72.2%`(13/18편):** 카페·콜드브루·컵커피 답변 18편 중 13편이 취침 경계선(`50mg`)을 넘는 음료를 추천했습니다. 오전 9시 아메리카노(150mg) 1잔을 누적하면 오후 4시 허용 한도는 `75.2mg`까지 줄어듭니다.
3. **저카페인·휴식 질문 AI 오안내 4건 및 2주 추천 교체 `56.5%`:**
   - *"카페인 적게 든 에너지 드링크"*: `Naver AI Briefing`이 당류 제로 `100mg` 제품(핫식스 더킹 제로·몬스터 에너지 울트라)을 첫 줄 추천으로 제시
   - *"휴식할 때 마시기 좋은 차"*: `Gemini 3.5 Flash-Lite`가 제주 후발효차 베이스인 **오설록 달빛걷기**를 무카페인 루이보스로 오안내
   - *"밤샘 에너지 드링크"*: `Naver AI Briefing`이 **박카스 계열**(1병 `30mg`)을 카페인 무첨가로 분류
   - **1.6배 해외 규격 충돌:** 같은 한국어 질문에 `Claude`(미국 `160mg`/`80mg`)와 국내 AI(한국 `100mg`/`62.5mg`)가 서로 다른 수치 제시
   - **2주 교체율 `56.5%`(`2026-12-13` → `2026-12-27`):** 캡슐 `73.7%`, 밤샘 에너지음료 `50.0%`, 티 브랜드 `39.3%`가 2주 만에 교체

---

## 주요 기능 및 차별화 흐름

1. **첫 화면 투명 컵 마감 시계 + 멀티 컵 누적 + 식약처 대상별 한도:** 현재 한국 시각(`KST`), 취침 시각(`22:00`~`01:00`), 반감기(`4h`/`5h`/`7h`), 식약처 일일 기준(`성인 400mg` · `임산부 300mg` · `청소년 125mg`), 오늘 이미 마신 잔 추가/삭제(자정 KST 자동 초기화)를 반영해 즉시 계산합니다.
2. **6개 AI 모델별 실시간 수면 위험 성적표 (`src/lib/genrank/live-home.ts`, `LiveAiScorecard.tsx`):** 서버가 GenRank API v2에서 받아온 최신 측정 주 6개 AI 답변의 1순위 추천 음료를 사용자의 현재 시각·취침 시각·누적 컵에 맞춰 실시간 재계산하고 각 브랜드의 GenRank `/ko-kr/e/` 및 질문 `/ko-kr/q/` 딥링크를 연결합니다.
3. **AI 답변 그대로 붙여넣기 즉시 검수 (`src/lib/caffeine/paste-auditor.ts`, `PasteAiAuditor.tsx`):** 사용자가 ChatGPT·Gemini·네이버 AI에게 방금 받은 답변을 붙여넣거나 실측 오안내 예시 3종을 누르면, 외부 LLM 호출 없이 브라우저에서 빠진 `mg`와 오안내 문구를 붉게 표시하고 실제 취침 시각 및 안전 대체 음료를 제시합니다.
4. **화면 내 즉시 실행 4종 & PWA 오프라인:** `50mg` 이하 안전 대체 음료 1탭 교체 · `1080×1350` 경고장 PNG 저장/모바일 네이티브 공유(`navigator.share`) · 매일 반복(`RRULE:FREQ=DAILY`) 또는 오늘 1회 RFC 5545 `.ics` 마감 알람 · 즐겨찾기 음료 주간 감시(`localStorage`) · PWA 설치(`/manifest.webmanifest`, `/sw.js`).

---

## 사용하는 GenRank.com API v2 경로

모든 API 호출은 서버 전용(`src/lib/genrank/client.ts`)이며 API 키는 환경변수 `GENRANK_API_KEY`에서만 읽어 브라우저에 노출되지 않습니다.

| API v2 경로 | 호출 코드 | 용도 및 캐시·갱신 정책 |
|---|---|---|
| `GET /api/v2/runs?language=ko&scope=national&weeks=8` | `src/lib/genrank/client.ts` | 최신 완료(`completed`) 전국 주간 회차·비교 주차 조회 (`6h` TTL + `ETag`) |
| `GET /api/v2/categories?language=ko&limit=1000` | `src/lib/genrank/client.ts` | 커피·차·에너지음료·카페 4개 카테고리 메타 조회 (`24h` TTL, `week_start` 키) |
| `GET /api/v2/categories/{key}/questions?language=ko` | `src/lib/genrank/client.ts` | 카테고리별 실존 질문 목록 조회 (`24h` TTL, `week_start` 키) |
| `GET /api/v2/categories/{key}/rankings?language=ko&week={week}` | `src/lib/genrank/client.ts` | 주차별 상위 추천 브랜드 순위·엔티티 슬러그 조회 (`24h` TTL, 새 주 롤오버) |
| `GET /api/v2/questions/{slug}/results?language=ko&week={week}` | `src/lib/genrank/client.ts` | 첫 화면 6개 AI 실시간 성적표(`live-home.ts`) 및 `/question/[slug]`·`/weekly` 원문 감사 (`24h` TTL, 새 주 롤오버) |

---

## 검색 노출 및 페이지별 메타데이터 (`114개` 인덱스 가능 SSR/SSG URL)

`src/app/sitemap.ts`와 `src/app/robots.ts`를 제공하며, 모든 페이지 그룹마다 고유 `<title>`, `<meta description>`, `canonical`, 동적 `1200×630` `og:image`(`opengraph-image.tsx`), 측정 주(`2026-12-27 주`), `출처: GenRank.com`, GenRank 딥링크를 포함합니다.

| 경로 그룹 | URL 수 | 예시 주소 | 공유 이미지 (`og:image`) |
|---|---:|---|---|
| 메인 마감 시계 | 1 | `/` | `/opengraph-image` |
| 공식 40종 음료별 마감표 | 40 | `/drink/starbucks-americano-tall` | `/drink/[id]/opengraph-image` |
| 6개 AI 질문 원문 감사 | 47 | `/question/food-energy-drinks-best-caffeine-content` | `/question/[slug]/opengraph-image` |
| 카테고리 허브 | 4 | `/category/products-food-coffee` | `/category/[key]/opengraph-image` |
| 섭취 시각별 50mg 통과표 | 19 | `/cutoff/16-00` | `/cutoff/[time]/opengraph-image` |
| 오안내 검증 · 주간 변동 · 안내 | 3 | `/audit/misleading`, `/weekly`, `/about` | `/audit/misleading/opengraph-image`, `/weekly/opengraph-image` |

---

## 느린 응답 · 빈 결과 · API 오류 상태 처리 (`src/components/StateView.tsx`)

실제 API 지연·장애·쿼터 임계치(`X-Quota-Daily-Remaining <= 20`) 발생 시 스테일 캐시 및 공식 영양표 로컬 계산기로 안전하게 폴백하며, 아래 쿼리로 3가지 상태 화면을 직접 확인할 수 있습니다.

- 느린 응답 안내: `/?state=slow` (스켈레톤 표시 + 캐시/로컬 계산기 계속 이용 안내)
- 빈 결과 안내: `/?state=empty` (조건 완화 및 기본 계산기 복귀 버튼)
- API 오류 안내: `/?state=error` (오류 원인 안내 + 재시도 + 로컬 계산기 유지)

---

## 로컬 실행 및 검증 방법

```bash
npm install
cp .env.example .env.local   # .env.local에 GENRANK_API_KEY=<발급키> 입력 (미입력 시에도 오프라인 스냅샷으로 실행 가능)
npm run dev                  # http://localhost:3000 실행
npm run check                # tsc --noEmit · next lint · Vitest 단위 테스트(38건) · next build
```

---

## 약동학 공식 및 출처

- **1차 반감기 모델:** $C(t) = \sum C_i \cdot 0.5^{(t - t_i)/t_{1/2}}$ (민감도: 빠름 `4h` · 표준 `5h` · 민감 `7h`, 취침 수면 경계선 `50mg`)
- **식약처 1일 최대 권고량:** 성인 `400mg`, 임산부 `300mg`, 청소년 `체중(kg) × 2.5mg`
- **외부 출처:** 출처: [GenRank.com](https://www.genrank.com/ko-kr/sources) · 식품의약품안전처 식품영양성분DB · 스타벅스 코리아·메가MGC커피·컴포즈커피·빽다방·투썸플레이스·폴바셋·더벤티·이디야·매일유업·동서식품·네스프레소·오설록·Twinings·몬스터 에너지·롯데칠성음료·레드불·동아제약 공식 영양표
