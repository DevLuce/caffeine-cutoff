# 몇 시에 잠들까? (Caffeine Cutoff Clock)

오후 3~5시 카페 키오스크나 책상 앞에서 *"지금 AI가 추천한 이 커피·차·에너지음료를 마시면 오늘 밤 몇 시에 잠들 수 있을까?"* 망설일 때, 약동학 1차 반감기 공식과 공식 영양표, 그리고 **GenRank.com** 실제 AI 답변 원문을 대조해 취침 시각 체내 잔류 카페인(mg)과 마지막 마감 시각을 계산하는 웹 도구입니다.

> 출처: [GenRank.com](https://www.genrank.com/ko-kr/c/products-food-coffee) (`2026-12-27` 주 전국 측정) · 식품의약품안전처 식품영양성분DB · 각 브랜드 공식 영양성분표

---

## 실제 GenRank.com 답변 원문 78편 실측 결과 (`2026-12-27` 주)

커피(`products-food-coffee`), 차(`products-food-tea`), 에너지음료(`products-food-energy-drinks`), 카페(`places-cafes`) 4개 카테고리의 핵심 13개 질문 × 6개 AI 모델(`Claude Haiku 5.5`, `Gemini 3.5 Flash-Lite`, `GPT-6 Luna`, `Google AI Overviews`, `Naver AI Tab`, `Naver AI Briefing`) 답변 원문 78편을 전수 검산했습니다.

1. **커피·차 답변 `96.7%`(58/60편) 카페인 `mg` 미기재:** 일반 커피 30편과 차 24편만 놓고 보면 일반 음료 함량 표기는 `0%`입니다. 카페·콜드브루·편의점 컵커피 답변 18편 중 **`72.2%`(13편)**가 오후 4시 섭취 시 밤 11시 체내 잔류 카페인이 수면 경계선(`50mg`)을 넘는 음료(132mg+)를 추천했습니다.
2. **저카페인·휴식 질문 오안내 4건 및 1.6배 해외 규격 충돌:**
   - *"카페인 적게 든 에너지 드링크"* 질문에서 `Naver AI Briefing`이 당류 제로 `100mg` 제품(핫식스 더킹 프로즌 블루 제로·몬스터 에너지 울트라)을 첫 줄 추천으로 제시
   - *"휴식할 때 마시기 좋은 차"* 질문에서 `Gemini 3.5 Flash-Lite`가 제주산 후발효차(카페인 함유) 베이스인 **오설록 달빛걷기**를 무카페인 루이보스로 오안내(`루이보스 문라이트`와 혼동)
   - *"밤샘 에너지 드링크"* 질문에서 `Naver AI Briefing`이 **박카스 계열**(실제 `30mg`)을 카페인 무첨가로 분류
   - 같은 한국어 질문에 `Claude Haiku 5.5`(미국 규격 `160mg`/`80mg`)와 국내 검색 AI(한국 규격 `100mg`/`62.5mg`)가 **1.6배 다른 수치**를 제시
3. **2주 만의 추천 절반 교체 (`56.5%`, `2026-12-13` → `2026-12-27`):** 캡슐 커피 `73.7%`, 밤샘 에너지 드링크 `50.0%`, 일반 티 브랜드 `39.3%`가 2주 만에 목록에서 사라졌습니다.

---

## 주요 기능 및 라우트 구성 (`114개` 인덱스 가능 SSR/SSG 경로)

- **`/` (메인 마감 시계 · PWA):** 현재 시각(`KST`) 자동 반영 · 취침 시각(`22:00`~`01:00`) · 민감도(`4h`/`5h`/`7h`) · **멀티 컵 누적 스택**(`오전 9시 아메리카노` + 점심 라떼·에너지음료·직접 입력 퀵 추가 및 개별 삭제) · 투명 컵 수위 & 24시간 반감기 곡선 SVG · 밤 11시 심박 진동 체감 · **안전 대체 음료 1탭 교체** · **HTML5 Canvas 경고장 PNG(`1080×1350`) 이미지 저장 및 모바일 네이티브 공유(`navigator.share`)** · `.ics` 마감 알람 다운로드 · 공유 링크 수신자 배너 및 상태 복원 · `localStorage` 개인 저장 및 새 측정 주 변동 배너 · **PWA 홈 화면 설치(`/manifest.webmanifest`, `180/192/512px` PNG 아이콘, 경량 오프라인 Service Worker `/sw.js`)** · `?state=slow|empty|error` 상태 화면
- **`/drink/[id]` (40개):** 공식 영양표 기반 음료별 취침 시각별 마감표 + 인터랙티브 계산기 + GenRank 브랜드(`/ko-kr/e/...`) 딥링크
- **`/question/[slug]` (47개):** 6개 AI 모델별 원문 `mg` 누락·수면 주의·오안내 자동 검산 + GenRank 질문(`/ko-kr/q/...`) 딥링크
- **`/category/[key]` (4개):** 커피·차·에너지음료·카페 카테고리 마감표 + GenRank 주차별(`/ko-kr/w/2026-53/c/...`) 딥링크
- **`/cutoff/[time]` (19개, `12:00`~`21:00`):** 시각별 밤 11시 `50mg` 통과 음료 vs 초과 음료 분류표
- **`/audit/misleading`, `/weekly`, `/about`:** 오안내 4대 증거, 2주간 `56.5%` 추천 교체 타임라인, 약동학 공식·출처 안내
- **검색·공유 지원:** `sitemap.xml`, `robots.txt`, 경로별 고유 `<title>`·`<meta description>`·`1200×630` 동적 `opengraph-image.tsx`

---

## 사용하는 GenRank.com API v2 경로

모든 API 호출은 서버 전용(`src/lib/genrank/client.ts`)으로 실행되며 브라우저에 키가 노출되지 않습니다.

| API v2 경로 | 용도 | 서버 캐시 TTL 및 갱신 정책 |
|---|---|---|
| `GET /api/v2/runs?language=ko&scope=national&weeks=8` | 최신 완료(`status === 'completed'`) 전국 주간 회차 및 비교 주차 조회 (`failed`/부분 회차 제외) | `6시간` (`RUNS_TTL_SECONDS`) + `ETag`/`If-None-Match` |
| `GET /api/v2/categories?language=ko&limit=1000` | 커피·차·에너지음료·카페 카테고리 메타·브랜드 수 조회 | `24시간` (`DATA_TTL_SECONDS`, `week_start` 키 포함) |
| `GET /api/v2/categories/{key}/questions?language=ko` | 카테고리별 실존 질문 슬러그 및 문장 조회 | `24시간` (`week_start` 키 포함) |
| `GET /api/v2/categories/{key}/rankings?language=ko&week={week_start}` | 주차별 카테고리 상위 추천 브랜드 순위·엔티티 슬러그 조회 | `24시간` (`week_start` 변경 시 자동 롤오버) |
| `GET /api/v2/questions/{slug}/results?language=ko&week={week_start}` | 6개 AI 모델 답변 원문(`responses`) 및 엔티티 추출·감사 | `24시간` (`week_start` 변경 시 자동 롤오버) |

- **쿼터 가드 및 폴백:** `X-Quota-*` / `X-RateLimit-*` 응답 헤더를 추적하며, 일일 잔여 한도가 안전 하한(`20회`) 이하로 내려가거나 `429`/타임아웃 발생 시 스테일 캐시 또는 공식 영양표 로컬 계산기로 안전하게 폴백합니다.

---

## 로컬 실행 방법

1. 의존성 설치:
   ```bash
   npm install
   ```
2. 환경변수 설정 (`.env.example` 참고, 프로젝트 루트에 `.env.local` 생성):
   ```bash
   GENRANK_API_KEY=<GenRank.com에서_발급받은_API_키>
   ```
3. 개발 서버 실행:
   ```bash
   npm run dev
   ```
4. 전체 검증 (타입 검사 · ESLint · Vitest 단위 테스트 · 프로덕션 빌드):
   ```bash
   npm run check
   ```

---

## 약동학 공식 및 출처

- **1차 반감기 모델:** $C(t) = \sum C_i \cdot 0.5^{(t - t_i)/t_{1/2}}$ (민감도: 빠름 `4h` · 표준 `5h` · 민감 `7h`, 취침 수면 경계선 `50mg`)
- **식약처 1일 최대 권고량:** 성인 `400mg`, 임산부 `300mg`, 청소년 `체중(kg) × 2.5mg`
- **데이터 출처:** 출처: [GenRank.com](https://www.genrank.com/ko-kr/sources) · 식품의약품안전처 식품영양성분DB · 스타벅스 코리아·메가MGC커피·컴포즈커피·빽다방·투썸플레이스·폴바셋·더벤티·이디야·매일유업·동서식품·네스프레소·오설록·Twinings·몬스터 에너지·롯데칠성음료·레드불·동아제약 공식 영양표
