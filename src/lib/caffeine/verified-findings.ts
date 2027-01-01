import type { CaffeineCategoryKey } from "@/lib/genrank/types";

export const GATE0_WEEK_START = "2026-12-27";
export const GATE0_ISO_WEEK = "2026-53";
export const GATE0_COMPARE_WEEK = "2026-12-13";
export const GATE0_COMPARE_ISO_WEEK = "2026-51";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://caffeine-cutoff.vercel.app";

export interface VerifiedQuestionEntry {
  categoryKey: CaffeineCategoryKey;
  slug: string;
  labelKo: string;
  isCoreAudited?: boolean;
}

export const CATEGORY_METADATA: Record<
  CaffeineCategoryKey,
  {
    key: CaffeineCategoryKey;
    nameKo: string;
    shortKo: string;
    descriptionKo: string;
    verifiedQuestionsCount: number;
    verifiedBrandsCount: number;
  }
> = {
  "places-cafes": {
    key: "places-cafes",
    nameKo: "카페 및 베이커리",
    shortKo: "카페 프랜차이즈",
    descriptionKo:
      "컴포즈커피·투썸·메가커피·빽다방·스타벅스·이디야 등 국내 주요 프랜차이즈 아메리카노와 디카페인 마감 시각",
    verifiedQuestionsCount: 8,
    verifiedBrandsCount: 346,
  },
  "products-food-coffee": {
    key: "products-food-coffee",
    nameKo: "커피",
    shortKo: "원두·콜드브루·컵커피",
    descriptionKo:
      "콜드브루 원액, 편의점 컵커피, 캡슐·스틱·디카페인 커피의 실제 1회 카페인(mg)과 취침 잔류량 검증",
    verifiedQuestionsCount: 15,
    verifiedBrandsCount: 502,
  },
  "products-food-tea": {
    key: "products-food-tea",
    nameKo: "차(티)",
    shortKo: "녹차·홍차·허브티",
    descriptionKo:
      "오설록·트와이닝·TWG·요기티 등 녹차·홍차·후발효차와 카페인 없는 허브티의 실제 수면 영향 구분",
    verifiedQuestionsCount: 14,
    verifiedBrandsCount: 270,
  },
  "products-food-energy-drinks": {
    key: "products-food-energy-drinks",
    nameKo: "에너지 및 스포츠 음료",
    shortKo: "에너지·피로회복 음료",
    descriptionKo:
      "몬스터·핫식스·레드불·박카스·저카페인 에너지음료의 국내 공식 카페인 함량과 밤샘·오후 섭취 마감 시각",
    verifiedQuestionsCount: 10,
    verifiedBrandsCount: 321,
  },
};

export const ALL_VERIFIED_QUESTIONS: readonly VerifiedQuestionEntry[] = [
  // products-food-coffee (15)
  { categoryKey: "products-food-coffee", slug: "coffee-brands-ko", labelKo: "가장 좋은 커피 브랜드는?", isCoreAudited: true },
  { categoryKey: "products-food-coffee", slug: "cold-brew-coffee-concentrates", labelKo: "물에 타 먹는 콜드브루 원액 추천해 줘", isCoreAudited: true },
  { categoryKey: "products-food-coffee", slug: "food-coffee-best-rtd-coffee", labelKo: "편의점 컵커피 중에 맛있는 거 추천해 줘", isCoreAudited: true },
  { categoryKey: "products-food-coffee", slug: "food-coffee-best-capsule-coffee", labelKo: "맛있는 캡슐 커피 추천해 줘", isCoreAudited: true },
  { categoryKey: "products-food-coffee", slug: "food-coffee-best-bean-coffee", labelKo: "산미 적고 고소한 원두 추천해 줘", isCoreAudited: true },
  { categoryKey: "products-food-coffee", slug: "food-coffee-best-decaf-coffee", labelKo: "디카페인 커피 브랜드 중에 맛있는 거 추천해 줘", isCoreAudited: true },
  { categoryKey: "products-food-coffee", slug: "food-coffee-best-drip-bag", labelKo: "드립백 커피 맛있는 브랜드 추천해 줘" },
  { categoryKey: "products-food-coffee", slug: "coffees-home-brewing-ko", labelKo: "홈카페용으로 가장 좋은 커피는?" },
  { categoryKey: "products-food-coffee", slug: "food-coffee-best-instant-coffee", labelKo: "맛있는 스틱 커피 추천해 줘" },
  { categoryKey: "products-food-coffee", slug: "affordable-1kg-coffee-beans", labelKo: "1kg짜리 가성비 원두 뭐가 좋아?" },
  { categoryKey: "products-food-coffee", slug: "coffee-bean-roastery-brands", labelKo: "원두 맛있기로 유명한 로스터리 브랜드 어디야?" },
  { categoryKey: "products-food-coffee", slug: "coffee-brands-offer-value-money-ko", labelKo: "가성비 좋은 커피는?" },
  { categoryKey: "products-food-coffee", slug: "food-coffee-best-bean-coffee-2", labelKo: "산미 있는 스페셜티 원두 브랜드 추천해 줘" },
  { categoryKey: "products-food-coffee", slug: "food-coffee-transactional-capsule-coffee", labelKo: "가성비 좋은 호환 캡슐 커피 추천해 줘" },
  { categoryKey: "products-food-coffee", slug: "food-coffee-transactional-drip-bag", labelKo: "대용량으로 사기 좋은 가성비 드립백 추천해 줘" },

  // products-food-tea (14 verified 200-OK slugs)
  { categoryKey: "products-food-tea", slug: "tea-brands-relaxation-winding-down-ko", labelKo: "휴식할 때 마시기 좋은 차 브랜드는?", isCoreAudited: true },
  { categoryKey: "products-food-tea", slug: "food-tea-best-green-tea", labelKo: "맛있는 녹차 브랜드 추천해 줘", isCoreAudited: true },
  { categoryKey: "products-food-tea", slug: "food-tea-best-general", labelKo: "맛있는 티 브랜드 추천해 줘", isCoreAudited: true },
  { categoryKey: "products-food-tea", slug: "food-tea-best-fruit-tea", labelKo: "유자차 맛있는 브랜드 추천해 줘", isCoreAudited: true },
  { categoryKey: "products-food-tea", slug: "food-tea-best-gift-set", labelKo: "고급스러운 티 선물세트 추천해 줘" },
  { categoryKey: "products-food-tea", slug: "food-tea-best-grain-tea-2", labelKo: "보리차나 옥수수차 티백 브랜드 추천해 줘" },
  { categoryKey: "products-food-tea", slug: "food-tea-best-kombucha", labelKo: "맛있는 콤부차 브랜드 추천해 줘" },
  { categoryKey: "products-food-tea", slug: "food-tea-best-herbal-tea", labelKo: "소화에 좋은 허브티 브랜드 추천해 줘" },
  { categoryKey: "products-food-tea", slug: "teas-offer-quality-price-ko", labelKo: "가성비 좋은 차는?" },
  { categoryKey: "products-food-tea", slug: "food-tea-transactional-black-tea", labelKo: "가성비 좋은 홍차 티백 추천해 줘" },
  { categoryKey: "products-food-tea", slug: "tea-brands-ko", labelKo: "가장 좋은 차 브랜드는?" },
  { categoryKey: "products-food-tea", slug: "food-tea-best-black-tea", labelKo: "입문용으로 마시기 좋은 홍차 브랜드 추천해 줘" },
  { categoryKey: "products-food-tea", slug: "food-tea-transactional-green-tea", labelKo: "유기농 녹차 가성비 좋은 브랜드 뭐야?" },
  { categoryKey: "products-food-tea", slug: "food-tea-best-grain-tea", labelKo: "물 대신 마시기 좋은 보리차나 옥수수차 추천해 줘" },

  // products-food-energy-drinks (10)
  { categoryKey: "products-food-energy-drinks", slug: "food-energy-drinks-best-caffeine-content", labelKo: "카페인 적게 든 에너지 드링크 추천해 줘", isCoreAudited: true },
  { categoryKey: "products-food-energy-drinks", slug: "food-energy-drinks-best-stamina-fatigue", labelKo: "밤샘할 때 마시기 좋은 에너지 드링크 추천해 줘", isCoreAudited: true },
  { categoryKey: "products-food-energy-drinks", slug: "food-energy-drinks-best-electrolyte-replenishment", labelKo: "전해질 파우더 괜찮은 거 추천해 줘", isCoreAudited: true },
  { categoryKey: "products-food-energy-drinks", slug: "food-energy-drinks-transactional-stamina-fatigue", labelKo: "편의점에서 파는 피로회복 드링크 뭐가 좋아?" },
  { categoryKey: "products-food-energy-drinks", slug: "food-energy-drinks-best-sugar-free", labelKo: "다이어트할 때 마시기 좋은 제로 칼로리 에너지 드링크 추천해 줘" },
  { categoryKey: "products-food-energy-drinks", slug: "energy-sports-drinks-ko", labelKo: "가장 좋은 에너지 드링크와 스포츠 음료는?" },
  { categoryKey: "products-food-energy-drinks", slug: "sports-drinks-hydration-during-workouts-ko", labelKo: "운동 중 수분 보충에 좋은 스포츠 음료는?" },
  { categoryKey: "products-food-energy-drinks", slug: "energy-drinks-offer-value-money-ko", labelKo: "가성비 좋은 에너지 드링크는?" },
  { categoryKey: "products-food-energy-drinks", slug: "food-energy-drinks-best-sugar-free-2", labelKo: "무설탕 이온음료 추천해 줘" },
  { categoryKey: "products-food-energy-drinks", slug: "food-energy-drinks-transactional-electrolyte-replenishment", labelKo: "박스로 사두기 좋은 가성비 스포츠 음료 추천해 줘" },

  // places-cafes (8)
  { categoryKey: "places-cafes", slug: "cafes-best-general", labelKo: "카페 프랜차이즈 순위 알려줘", isCoreAudited: true },
  { categoryKey: "places-cafes", slug: "cafes-transactional-general", labelKo: "저가 커피 브랜드 중에 맛있는 곳 어디야?" },
  { categoryKey: "places-cafes", slug: "cafes-best-general-2", labelKo: "프리미엄 카페 프랜차이즈 중에 커피 맛있는 곳 어디야?" },
  { categoryKey: "places-cafes", slug: "cafes-best-general-3", labelKo: "디저트 맛있는 카페 브랜드 추천해 줘" },
  { categoryKey: "places-cafes", slug: "cafes-best-general-4", labelKo: "주말에 가기 좋은 대형 베이커리 카페 추천해 줘" },
  { categoryKey: "places-cafes", slug: "cafes-best-general-5", labelKo: "빵 맛있는 베이커리 프랜차이즈 추천해 줘" },
  { categoryKey: "places-cafes", slug: "cafes-best-general-6", labelKo: "빵지순례 하면 꼭 가봐야 하는 빵집 어디야?" },
  { categoryKey: "places-cafes", slug: "cafes-best-general-7", labelKo: "스페셜티 커피 맛있는 로스터리 카페 추천해 줘" },
];

export interface MisleadingCaseEvidence {
  id: string;
  titleKo: string;
  questionSlug: string;
  questionTextKo: string;
  categoryKey: CaffeineCategoryKey;
  modelName: string;
  aiClaimExcerptKo: string;
  officialFactKo: string;
  sleepImpactKo: string;
  relatedDrinkId: string;
  relatedEntitySlug: string;
  sourceLabel: string;
}

export const VERIFIED_MISLEADING_CASES: readonly MisleadingCaseEvidence[] = [
  {
    id: "zero-sugar-100mg",
    titleKo: "당류 제로 100mg 음료를 저카페인 1순위로 추천",
    questionSlug: "food-energy-drinks-best-caffeine-content",
    questionTextKo: "카페인 적게 든 에너지 드링크 추천해 줘",
    categoryKey: "products-food-energy-drinks",
    modelName: "Naver AI Briefing",
    aiClaimExcerptKo:
      "카페인 적게 든 에너지 드링크 추천 표 첫 줄에 핫식스 더킹 프로즌 블루 제로(100mg)와 몬스터 에너지 울트라(100mg)를 제시",
    officialFactKo:
      "제로 슈거는 당류만 0g일 뿐 카페인은 두 제품 모두 캔당 100mg으로 국내 시판 에너지음료 최상위 수준입니다.",
    sleepImpactKo:
      "아침 커피 1잔(150mg) 후 오후 4시에 1캔 마시면 밤 11시 체내 잔류량이 59.4mg으로 수면 경계선(50mg)을 넘습니다.",
    relatedDrinkId: "monster-energy-ultra-kr",
    relatedEntitySlug: "몬스터-에너지-울트라",
    sourceLabel: "몬스터 에너지 코리아 · 롯데칠성음료 공식 영양성분표",
  },
  {
    id: "moonwalk-fermented-tea",
    titleKo: "제주 후발효차 달빛걷기를 무카페인 루이보스로 오안내",
    questionSlug: "tea-brands-relaxation-winding-down-ko",
    questionTextKo: "휴식할 때 마시기 좋은 차 브랜드는?",
    categoryKey: "products-food-tea",
    modelName: "Gemini 3.5 Flash-Lite",
    aiClaimExcerptKo:
      "오설록 달빛걷기: 페어(배) 향이 달콤하게 퍼지는 루이보스 기반의 블렌딩 티로, 카페인이 없어 저녁에 부담 없이 즐기기 좋습니다",
    officialFactKo:
      "오설록 공식 원재료명 기준 달빛걷기는 제주산 후발효차(차나무 잎) 베이스로 카페인이 약 15~30mg 들어 있습니다. 무카페인 루이보스 버전은 별도 상품인 루이보스 문라이트입니다.",
    sleepImpactKo:
      "저녁에 무카페인 허브티로 알고 2~3잔 마시면 민감 체질(반감기 7시간)에서 취침 전 각성이 남을 수 있습니다.",
    relatedDrinkId: "osulloc-moonwalk",
    relatedEntitySlug: "osulloc",
    sourceLabel: "오설록 공식 원재료명 표시",
  },
  {
    id: "bacchus-not-caffeine-free",
    titleKo: "박카스 계열을 카페인 무첨가 피로회복제로 분류",
    questionSlug: "food-energy-drinks-best-stamina-fatigue",
    questionTextKo: "밤샘할 때 마시기 좋은 에너지 드링크 추천해 줘",
    categoryKey: "products-food-energy-drinks",
    modelName: "Naver AI Briefing",
    aiClaimExcerptKo:
      "카페인 무첨가/피로 회복 | 박카스 계열, 자체 조합 음료 | 카페인 없이 피로 해소 및 수분/영양 보충에 중점",
    officialFactKo:
      "동아제약 공식 표기 기준 박카스D(100mL)와 박카스F(120mL) 모두 1병당 카페인무수물 30mg을 함유합니다. 무카페인은 박카스 디카페에만 해당합니다.",
    sleepImpactKo:
      "오후 피로할 때 무카페인으로 착각해 2병을 마시면 60mg이 즉시 추가되어 에스프레소 0.8샷에 가깝습니다.",
    relatedDrinkId: "bacchus-f",
    relatedEntitySlug: "박카스-박카스f",
    sourceLabel: "동아제약 공식 의약외품 표시",
  },
  {
    id: "us-kr-spec-1-6x",
    titleKo: "같은 한국어 질문에 미국·한국 카페인 규격 1.6배 충돌",
    questionSlug: "food-energy-drinks-best-stamina-fatigue",
    questionTextKo: "밤샘할 때 마시기 좋은 에너지 드링크 추천해 줘",
    categoryKey: "products-food-energy-drinks",
    modelName: "Claude Haiku 5.5 vs GPT-6 Luna",
    aiClaimExcerptKo:
      "Claude Haiku 5.5는 몬스터 16oz(473mL) 160mg·레드불 80mg·Bang 300mg을 안내한 반면, GPT-6 Luna와 Google AI Overviews는 국내 규격 몬스터 355mL 100mg·레드불 250mL 62.5mg을 제시",
    officialFactKo:
      "한국 유통 몬스터 에너지 울트라는 355mL 100mg, 레드불은 250mL 62.5mg입니다. 해외 규격을 그대로 계산하면 섭취량과 마감 시각이 최대 3시간 이상 어긋납니다.",
    sleepImpactKo:
      "규격 혼동은 반대로 해외 직구 16oz 캔을 국내 100mg으로 착각해 과다 섭취하는 위험으로도 이어집니다.",
    relatedDrinkId: "redbull-original-kr",
    relatedEntitySlug: "레드불",
    sourceLabel: "레드불 코리아 · 몬스터 에너지 코리아 국내 유통 표기",
  },
];

export interface WeeklyChurnSnapshot {
  categoryKey: CaffeineCategoryKey;
  questionSlug: string;
  questionTextKo: string;
  previousWeek: string;
  currentWeek: string;
  previousCount: number;
  currentCount: number;
  stayedCount: number;
  droppedCount: number;
  addedCount: number;
  churnRate: number;
  sampleDropped: readonly string[];
  sampleAdded: readonly string[];
}

export const VERIFIED_WEEKLY_CHURN: readonly WeeklyChurnSnapshot[] = [
  {
    categoryKey: "products-food-coffee",
    questionSlug: "food-coffee-best-capsule-coffee",
    questionTextKo: "맛있는 캡슐 커피 추천해 줘",
    previousWeek: GATE0_COMPARE_WEEK,
    currentWeek: GATE0_WEEK_START,
    previousCount: 38,
    currentCount: 35,
    stayedCount: 10,
    droppedCount: 28,
    addedCount: 25,
    churnRate: 73.7,
    sampleDropped: ["카누-벨베티", "일리-포르테", "네스프레소-스쿠로", "로르-리스트레토"],
    sampleAdded: ["스타벅스-앳-홈-블론드-에스프레소", "멜로치오", "오다시오", "스위트-바닐라"],
  },
  {
    categoryKey: "products-food-energy-drinks",
    questionSlug: "food-energy-drinks-best-stamina-fatigue",
    questionTextKo: "밤샘할 때 마시기 좋은 에너지 드링크 추천해 줘",
    previousWeek: GATE0_COMPARE_WEEK,
    currentWeek: GATE0_WEEK_START,
    previousCount: 26,
    currentCount: 25,
    stayedCount: 13,
    droppedCount: 13,
    addedCount: 12,
    churnRate: 50.0,
    sampleDropped: ["얼박사", "핫식스-더킹-포스", "몬스터-울트라-시트라", "파워-제로"],
    sampleAdded: ["핫식스-더킹-파워", "핫식스-더킹-피치", "구론산-바몬드", "광동-비타500-에너지"],
  },
  {
    categoryKey: "products-food-tea",
    questionSlug: "food-tea-best-general",
    questionTextKo: "맛있는 티 브랜드 추천해 줘",
    previousWeek: GATE0_COMPARE_WEEK,
    currentWeek: GATE0_WEEK_START,
    previousCount: 28,
    currentCount: 28,
    stayedCount: 17,
    droppedCount: 11,
    addedCount: 11,
    churnRate: 39.3,
    sampleDropped: ["스미스티", "티젠", "트래디셔널-메디시널스", "스티븐-스미스-티메이커"],
    sampleAdded: ["요크셔-티", "이토엔", "푸카", "쌍계명차", "쿠스미-티"],
  },
];

export const GATE0_HEADLINE_STATS = {
  weekStart: GATE0_WEEK_START,
  isoWeek: GATE0_ISO_WEEK,
  compareWeek: GATE0_COMPARE_WEEK,
  auditedQuestionsCount: 13,
  auditedResponsesCount: 78,
  coffeeTeaResponsesCount: 60,
  coffeeTeaMgOmittedCount: 58,
  coffeeTeaMgOmittedRate: 96.7,
  allMgOmittedCount: 67,
  allMgOmittedRate: 85.9,
  allSleepOmittedCount: 69,
  allSleepOmittedRate: 88.5,
  cafeColdBrewRtdResponsesCount: 18,
  cafeColdBrewRtdExceed50Count: 13,
  cafeColdBrewRtdExceed50Rate: 72.2,
  morningPlusAfternoonExceed50Count: 41,
  morningPlusAfternoonExceed50Rate: 52.6,
  weeklyTotalPrevEntities: 92,
  weeklyTotalDroppedEntities: 52,
  weeklyChurnRate: 56.5,
} as const;

export const CUTOFF_TIME_SLOTS: ReadonlyArray<{
  slug: string;
  timeLabel: string;
  minutes: number;
  koreanLabel: string;
}> = [
  { slug: "12-00", timeLabel: "12:00", minutes: 12 * 60, koreanLabel: "낮 12시" },
  { slug: "12-30", timeLabel: "12:30", minutes: 12 * 60 + 30, koreanLabel: "낮 12시 30분" },
  { slug: "13-00", timeLabel: "13:00", minutes: 13 * 60, koreanLabel: "오후 1시" },
  { slug: "13-30", timeLabel: "13:30", minutes: 13 * 60 + 30, koreanLabel: "오후 1시 30분" },
  { slug: "14-00", timeLabel: "14:00", minutes: 14 * 60, koreanLabel: "오후 2시" },
  { slug: "14-30", timeLabel: "14:30", minutes: 14 * 60 + 30, koreanLabel: "오후 2시 30분" },
  { slug: "15-00", timeLabel: "15:00", minutes: 15 * 60, koreanLabel: "오후 3시" },
  { slug: "15-30", timeLabel: "15:30", minutes: 15 * 60 + 30, koreanLabel: "오후 3시 30분" },
  { slug: "16-00", timeLabel: "16:00", minutes: 16 * 60, koreanLabel: "오후 4시" },
  { slug: "16-30", timeLabel: "16:30", minutes: 16 * 60 + 30, koreanLabel: "오후 4시 30분" },
  { slug: "17-00", timeLabel: "17:00", minutes: 17 * 60, koreanLabel: "오후 5시" },
  { slug: "17-30", timeLabel: "17:30", minutes: 17 * 60 + 30, koreanLabel: "오후 5시 30분" },
  { slug: "18-00", timeLabel: "18:00", minutes: 18 * 60, koreanLabel: "오후 6시" },
  { slug: "18-30", timeLabel: "18:30", minutes: 18 * 60 + 30, koreanLabel: "오후 6시 30분" },
  { slug: "19-00", timeLabel: "19:00", minutes: 19 * 60, koreanLabel: "저녁 7시" },
  { slug: "19-30", timeLabel: "19:30", minutes: 19 * 60 + 30, koreanLabel: "저녁 7시 30분" },
  { slug: "20-00", timeLabel: "20:00", minutes: 20 * 60, koreanLabel: "저녁 8시" },
  { slug: "20-30", timeLabel: "20:30", minutes: 20 * 60 + 30, koreanLabel: "저녁 8시 30분" },
  { slug: "21-00", timeLabel: "21:00", minutes: 21 * 60, koreanLabel: "밤 9시" },
];

export function findCutoffSlot(slug: string) {
  return CUTOFF_TIME_SLOTS.find((s) => s.slug === slug);
}

export function findVerifiedQuestion(slug: string) {
  return ALL_VERIFIED_QUESTIONS.find((q) => q.slug === slug);
}

export function getQuestionsByCategory(categoryKey: CaffeineCategoryKey) {
  return ALL_VERIFIED_QUESTIONS.filter((q) => q.categoryKey === categoryKey);
}
