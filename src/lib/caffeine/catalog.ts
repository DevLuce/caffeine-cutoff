import {
  caffeineRemainingAt,
  resolveBedtimeAbsoluteMinutes,
  SLEEP_THRESHOLD_MG,
  type CaffeineIntake,
} from "@/lib/caffeine/pharmacokinetics";
import type { CaffeineCategoryKey } from "@/lib/genrank/types";

export type DrinkType =
  | "americano"
  | "cold_brew"
  | "latte"
  | "rtd_coffee"
  | "capsule"
  | "stick_mix"
  | "decaf"
  | "green_tea"
  | "matcha"
  | "black_tea"
  | "fermented_tea"
  | "herbal_tea"
  | "energy_drink"
  | "fatigue_drink";

export interface DrinkCatalogItem {
  id: string;
  nameKo: string;
  brandKo: string;
  categoryKey: CaffeineCategoryKey;
  drinkType: DrinkType;
  /** Exact entity_slug verified in GenRank API v2 Gate 0 probe. */
  genrankEntitySlug: string;
  servingMl: number;
  servingLabelKo: string;
  /** Official single-serving caffeine amount in mg. */
  caffeineMg: number;
  /** Official reported range [min, max] when temperature/size/extraction varies. */
  caffeineRangeMg: readonly [number, number];
  sourceLabel: string;
  sourceUrl: string;
  notesKo: string;
  isCaffeineFree: boolean;
  isLowCaffeine: boolean;
  /** Keywords used by the deterministic response audit engine to match mentions. */
  auditKeywords: readonly string[];
}

export const DRINK_CATALOG: readonly DrinkCatalogItem[] = [
  // --- Cafe Chains (places-cafes & products-food-coffee) ---
  {
    id: "starbucks-americano-tall",
    nameKo: "스타벅스 카페 아메리카노 (Tall)",
    brandKo: "스타벅스",
    categoryKey: "places-cafes",
    drinkType: "americano",
    genrankEntitySlug: "스타벅스",
    servingMl: 355,
    servingLabelKo: "Tall 355mL (2샷)",
    caffeineMg: 150,
    caffeineRangeMg: [150, 150],
    sourceLabel: "스타벅스 코리아 공식 영양정보",
    sourceUrl: "https://www.starbucks.co.kr/menu/drink_list.do",
    notesKo: "HOT/ICE Tall 동일 150mg (Grande 225mg, Venti 300mg).",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["스타벅스 아메리카노", "스타벅스"],
  },
  {
    id: "starbucks-cold-brew-tall",
    nameKo: "스타벅스 콜드 브루 (Tall)",
    brandKo: "스타벅스",
    categoryKey: "places-cafes",
    drinkType: "cold_brew",
    genrankEntitySlug: "스타벅스",
    servingMl: 355,
    servingLabelKo: "Tall 355mL",
    caffeineMg: 155,
    caffeineRangeMg: [155, 155],
    sourceLabel: "스타벅스 코리아 공식 영양정보",
    sourceUrl: "https://www.starbucks.co.kr/menu/drink_list.do",
    notesKo: "부드러운 맛과 달리 동일 용량 아메리카노(150mg)보다 카페인이 높음.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["스타벅스 콜드 브루", "스타벅스 콜드브루"],
  },
  {
    id: "starbucks-cafe-latte-tall",
    nameKo: "스타벅스 카페 라떼 (Tall)",
    brandKo: "스타벅스",
    categoryKey: "places-cafes",
    drinkType: "latte",
    genrankEntitySlug: "스타벅스",
    servingMl: 355,
    servingLabelKo: "Tall 355mL (1샷)",
    caffeineMg: 75,
    caffeineRangeMg: [75, 75],
    sourceLabel: "스타벅스 코리아 공식 영양정보",
    sourceUrl: "https://www.starbucks.co.kr/menu/drink_list.do",
    notesKo: "Tall 기준 1샷(75mg)으로 아메리카노(2샷, 150mg)의 절반 수준.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["스타벅스 카페라떼", "스타벅스 라떼"],
  },
  {
    id: "starbucks-malcha-latte-tall",
    nameKo: "스타벅스 제주 말차 라떼 (Tall)",
    brandKo: "스타벅스",
    categoryKey: "places-cafes",
    drinkType: "matcha",
    genrankEntitySlug: "스타벅스",
    servingMl: 355,
    servingLabelKo: "Tall 355mL",
    caffeineMg: 60,
    caffeineRangeMg: [55, 65],
    sourceLabel: "스타벅스 코리아 공식 영양정보",
    sourceUrl: "https://www.starbucks.co.kr/menu/drink_list.do",
    notesKo: "커피가 아니지만 찻잎을 통째로 갈아 넣어 에스프레소 약 0.8샷 분량의 카페인 함유.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["말차 라떼", "말차라떼"],
  },
  {
    id: "starbucks-decaf-americano-tall",
    nameKo: "스타벅스 디카페인 아메리카노 (Tall)",
    brandKo: "스타벅스",
    categoryKey: "places-cafes",
    drinkType: "decaf",
    genrankEntitySlug: "스타벅스",
    servingMl: 355,
    servingLabelKo: "Tall 355mL",
    caffeineMg: 10,
    caffeineRangeMg: [5, 10],
    sourceLabel: "스타벅스 코리아 공식 영양정보",
    sourceUrl: "https://www.starbucks.co.kr/menu/drink_list.do",
    notesKo: "디카페인도 0mg은 아니며 1잔당 약 5~10mg 잔류. 오후 4시 이후 안전 대체재.",
    isCaffeineFree: false,
    isLowCaffeine: true,
    auditKeywords: ["스타벅스 디카페인"],
  },
  {
    id: "mega-ice-americano",
    nameKo: "메가MGC커피 아이스 아메리카노 (24oz)",
    brandKo: "메가커피",
    categoryKey: "places-cafes",
    drinkType: "americano",
    genrankEntitySlug: "메가커피",
    servingMl: 710,
    servingLabelKo: "24oz (710mL, ICE)",
    caffeineMg: 200,
    caffeineRangeMg: [193, 200],
    sourceLabel: "메가MGC커피 공식 영양성분표",
    sourceUrl: "https://www.mega-mgccoffee.com/menu/",
    notesKo: "공식 표기 약 199.7mg. 오후 4시 섭취 시 밤 11시에도 75.7mg 잔류(표준 5h 기준).",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["메가커피", "메가MGC커피", "메가엠지씨커피"],
  },
  {
    id: "mega-hot-americano",
    nameKo: "메가MGC커피 핫 아메리카노 (20oz)",
    brandKo: "메가커피",
    categoryKey: "places-cafes",
    drinkType: "americano",
    genrankEntitySlug: "메가커피",
    servingMl: 591,
    servingLabelKo: "20oz (591mL, HOT)",
    caffeineMg: 236,
    caffeineRangeMg: [193, 236],
    sourceLabel: "메가MGC커피 공식 영양성분표",
    sourceUrl: "https://www.mega-mgccoffee.com/menu/",
    notesKo: "따뜻한 대용량 아메리카노는 아이스보다 원두 추출량 비중이 높아 최대 236mg 수준.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["메가커피 핫 아메리카노"],
  },
  {
    id: "compose-ice-americano",
    nameKo: "컴포즈커피 아이스 아메리카노 (20oz)",
    brandKo: "컴포즈커피",
    categoryKey: "places-cafes",
    drinkType: "americano",
    genrankEntitySlug: "컴포즈커피",
    servingMl: 591,
    servingLabelKo: "20oz (591mL)",
    caffeineMg: 186,
    caffeineRangeMg: [156, 186],
    sourceLabel: "컴포즈커피 공식 영양성분표",
    sourceUrl: "https://composecoffee.com/menu",
    notesKo: "기본 20oz 기준 185.8mg (빅포즈 946mL는 371.6mg으로 성인 1일 권고량 93%).",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["컴포즈커피"],
  },
  {
    id: "paiks-ice-americano",
    nameKo: "빽다방 앗!메리카노 (ICED)",
    brandKo: "빽다방",
    categoryKey: "places-cafes",
    drinkType: "americano",
    genrankEntitySlug: "빽다방",
    servingMl: 625,
    servingLabelKo: "ICED 기본 (약 625~710mL)",
    caffeineMg: 237,
    caffeineRangeMg: [166, 293],
    sourceLabel: "빽다방 공식 메뉴 영양성분표",
    sourceUrl: "https://paikdabang.com/menu/menu_coffee/",
    notesKo: "대용량 고카페인 대표 메뉴. 정오 전후 이후 마시면 밤 11시 50mg 초과 가능성 높음.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["빽다방"],
  },
  {
    id: "twosome-americano-regular",
    nameKo: "투썸플레이스 아메리카노 (Regular)",
    brandKo: "투썸플레이스",
    categoryKey: "places-cafes",
    drinkType: "americano",
    genrankEntitySlug: "투썸",
    servingMl: 355,
    servingLabelKo: "Regular 355mL (블랙그라운드 기준)",
    caffeineMg: 145,
    caffeineRangeMg: [145, 186],
    sourceLabel: "투썸플레이스 공식 영양정보",
    sourceUrl: "https://www.twosome.co.kr/mn/menuInfoList.do",
    notesKo: "원두 선택(블랙그라운드/아로마노트)과 사이즈에 따라 145~186mg 범위.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["투썸플레이스", "투썸"],
  },
  {
    id: "paulbassett-lungo-standard",
    nameKo: "폴바셋 룽고 (Standard)",
    brandKo: "폴바셋",
    categoryKey: "places-cafes",
    drinkType: "americano",
    genrankEntitySlug: "폴바셋",
    servingMl: 355,
    servingLabelKo: "Standard 355mL",
    caffeineMg: 140,
    caffeineRangeMg: [130, 150],
    sourceLabel: "폴바셋 공식 영양정보",
    sourceUrl: "https://www.baristapaulbassett.co.kr/menu/List.pb",
    notesKo: "시그니처 룽고 기준 약 140mg. 오후 4시 섭취 시 밤 11시 53.0mg 잔류.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["폴바셋"],
  },
  {
    id: "paulbassett-decaf-americano",
    nameKo: "폴바셋 디카페인 아메리카노 (ICED)",
    brandKo: "폴바셋",
    categoryKey: "places-cafes",
    drinkType: "decaf",
    genrankEntitySlug: "폴바셋",
    servingMl: 355,
    servingLabelKo: "Standard 355mL (ICED)",
    caffeineMg: 11,
    caffeineRangeMg: [10, 17],
    sourceLabel: "폴바셋 공식 영양정보",
    sourceUrl: "https://www.baristapaulbassett.co.kr/menu/List.pb",
    notesKo: "아이스 약 11mg, 핫 약 17mg으로 일반 룽고 대비 90% 이상 저감.",
    isCaffeineFree: false,
    isLowCaffeine: true,
    auditKeywords: ["폴바셋 디카페인"],
  },
  {
    id: "theventi-ice-americano",
    nameKo: "더벤티 아이스 아메리카노 (24oz)",
    brandKo: "더벤티",
    categoryKey: "places-cafes",
    drinkType: "americano",
    genrankEntitySlug: "더벤티",
    servingMl: 710,
    servingLabelKo: "24oz (약 710mL)",
    caffeineMg: 194,
    caffeineRangeMg: [185, 200],
    sourceLabel: "더벤티 공식 영양정보",
    sourceUrl: "https://www.theventi.co.kr/new2022/menu/all.html",
    notesKo: "대용량 기준 약 194mg. 오후 2시 이전 마감 권장.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["더벤티"],
  },
  {
    id: "theventi-decaf-americano",
    nameKo: "더벤티 디카페인 아메리카노 (라지)",
    brandKo: "더벤티",
    categoryKey: "places-cafes",
    drinkType: "decaf",
    genrankEntitySlug: "더벤티",
    servingMl: 600,
    servingLabelKo: "Large 600mL",
    caffeineMg: 26,
    caffeineRangeMg: [24, 26],
    sourceLabel: "더벤티 공식 영양정보",
    sourceUrl: "https://www.theventi.co.kr/new2022/menu/all.html",
    notesKo: "대용량 특성상 디카페인이라도 26mg 함유. 민감 체질은 저녁 늦게 2잔 이상 주의.",
    isCaffeineFree: false,
    isLowCaffeine: true,
    auditKeywords: ["더벤티 디카페인"],
  },
  {
    id: "ediya-decaf-cold-brew",
    nameKo: "이디야 디카페인 콜드브루 아메리카노",
    brandKo: "이디야",
    categoryKey: "places-cafes",
    drinkType: "decaf",
    genrankEntitySlug: "이디야",
    servingMl: 420,
    servingLabelKo: "Large 420mL",
    caffeineMg: 5,
    caffeineRangeMg: [4, 7],
    sourceLabel: "이디야커피 공식 영양성분표",
    sourceUrl: "https://www.ediya.com/contents/drink.html",
    notesKo: "카페인 90% 이상 제거로 1잔 약 5mg 수준. 늦은 오후 커피 대안.",
    isCaffeineFree: false,
    isLowCaffeine: true,
    auditKeywords: ["이디야 디카페인", "이디야"],
  },

  // --- Retail Coffee: Cold Brew, RTD Cup, Capsule, Stick (products-food-coffee) ---
  {
    id: "handium-cold-brew-serving",
    nameKo: "핸디엄 콜드브루 원액 (1잔 희석 기준)",
    brandKo: "핸디엄",
    categoryKey: "products-food-coffee",
    drinkType: "cold_brew",
    genrankEntitySlug: "핸디엄-콜드브루-원액",
    servingMl: 250,
    servingLabelKo: "원액 50mL + 물 200mL (1:4 희석)",
    caffeineMg: 155,
    caffeineRangeMg: [130, 180],
    sourceLabel: "식약처 식품영양성분DB 콜드브루 기준 및 제조사 표기",
    sourceUrl: "https://various.foodsafetykorea.go.kr/nutrient/",
    notesKo: "원액 희석 비율을 진하게(1:3) 타면 1잔 카페인이 180mg 이상으로 급상승.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["핸디엄 콜드브루", "콜드브루 원액"],
  },
  {
    id: "momos-cold-brew-serving",
    nameKo: "모모스커피 콜드브루 원액 (1잔 희석 기준)",
    brandKo: "모모스커피",
    categoryKey: "products-food-coffee",
    drinkType: "cold_brew",
    genrankEntitySlug: "모모스커피-콜드브루-원액-500ml",
    servingMl: 250,
    servingLabelKo: "원액 50mL + 물 200mL",
    caffeineMg: 150,
    caffeineRangeMg: [130, 175],
    sourceLabel: "식약처 식품영양성분DB 콜드브루 기준",
    sourceUrl: "https://various.foodsafetykorea.go.kr/nutrient/",
    notesKo: "커피 카테고리 #2 인기 로스터리. 일반 원액 1잔 희석 시 오후 4시 이후 수면 경계선 초과.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["모모스커피 콜드브루", "모모스커피"],
  },
  {
    id: "baristarules-coldbrew-black",
    nameKo: "매일 바리스타룰스 콜드브루 블랙 (325mL)",
    brandKo: "바리스타룰스",
    categoryKey: "products-food-coffee",
    drinkType: "rtd_coffee",
    genrankEntitySlug: "바리스타룰스",
    servingMl: 325,
    servingLabelKo: "1컵 325mL",
    caffeineMg: 150,
    caffeineRangeMg: [145, 155],
    sourceLabel: "매일유업 공식 영양정보 표기",
    sourceUrl: "https://www.maeil.com/",
    notesKo: "편의점 RTD 컵커피 중 고카페인 축. 오후 4시 섭취 시 밤 11시 56.8mg 잔류.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["바리스타룰스 콜드브루", "바리스타룰스"],
  },
  {
    id: "baristarules-espresso-latte",
    nameKo: "매일 바리스타룰스 에스프레소라떼 (250mL)",
    brandKo: "바리스타룰스",
    categoryKey: "products-food-coffee",
    drinkType: "rtd_coffee",
    genrankEntitySlug: "바리스타룰스-에스프레소라떼",
    servingMl: 250,
    servingLabelKo: "1컵 250mL",
    caffeineMg: 138,
    caffeineRangeMg: [120, 145],
    sourceLabel: "매일유업 공식 영양정보 표기",
    sourceUrl: "https://www.maeil.com/",
    notesKo: "작은 250mL 컵이지만 카페인이 높아 오후 4시 1컵만으로 밤 11시 50mg을 초과.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["바리스타룰스 에스프레소라떼", "바리스타룰스 스모키"],
  },
  {
    id: "baristarules-decaf-latte",
    nameKo: "매일 바리스타룰스 디카페인 라떼 (325mL)",
    brandKo: "바리스타룰스",
    categoryKey: "products-food-coffee",
    drinkType: "decaf",
    genrankEntitySlug: "바리스타룰스",
    servingMl: 325,
    servingLabelKo: "1컵 325mL",
    caffeineMg: 5,
    caffeineRangeMg: [3, 5],
    sourceLabel: "매일유업 공식 영양정보 표기",
    sourceUrl: "https://www.maeil.com/",
    notesKo: "편의점 컵커피 중 늦은 오후에도 50mg 걱정 없이 마실 수 있는 디카페인 대안.",
    isCaffeineFree: false,
    isLowCaffeine: true,
    auditKeywords: ["바리스타룰스 디카페인"],
  },
  {
    id: "nespresso-volluto-capsule",
    nameKo: "네스프레소 볼루토 (오리지널 캡슐 1개)",
    brandKo: "네스프레소",
    categoryKey: "products-food-coffee",
    drinkType: "capsule",
    genrankEntitySlug: "네스프레소-볼루토",
    servingMl: 40,
    servingLabelKo: "에스프레소 40mL (1캡슐)",
    caffeineMg: 60,
    caffeineRangeMg: [55, 65],
    sourceLabel: "네스프레소 공식 카페인 가이드 (아라비카 오리지널 캡슐 기준)",
    sourceUrl: "https://www.nespresso.com/kr/ko/",
    notesKo: "단독 1캡슐은 60mg이나, 아이스 아메리카노로 2캡슐 추출 시 120mg으로 증가.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["네스프레소 볼루토", "네스프레소 아르페지오", "네스프레소"],
  },
  {
    id: "nespresso-decaffeinato-capsule",
    nameKo: "네스프레소 디카페나토 (오리지널 캡슐 1개)",
    brandKo: "네스프레소",
    categoryKey: "products-food-coffee",
    drinkType: "decaf",
    genrankEntitySlug: "네스프레소-디카페나토",
    servingMl: 40,
    servingLabelKo: "에스프레소 40mL (1캡슐)",
    caffeineMg: 3,
    caffeineRangeMg: [2, 4],
    sourceLabel: "네스프레소 공식 카페인 가이드",
    sourceUrl: "https://www.nespresso.com/kr/ko/",
    notesKo: "1캡슐당 2~4mg 수준으로 저녁 홈카페 대안으로 적합.",
    isCaffeineFree: false,
    isLowCaffeine: true,
    auditKeywords: ["네스프레소 디카페나토"],
  },
  {
    id: "kanu-mild-mini",
    nameKo: "카누 마일드 로스트 아메리카노 미니 (1스틱)",
    brandKo: "동서식품 카누",
    categoryKey: "products-food-coffee",
    drinkType: "stick_mix",
    genrankEntitySlug: "카누-마일드-로스트-아메리카노",
    servingMl: 120,
    servingLabelKo: "미니 0.9g 1스틱",
    caffeineMg: 45,
    caffeineRangeMg: [40, 50],
    sourceLabel: "식약처 식품영양성분DB 및 동서식품 표기",
    sourceUrl: "https://various.foodsafetykorea.go.kr/nutrient/",
    notesKo: "1스틱은 45mg이나 사무실에서 2스틱 진하게 타면 90mg.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["카누 마일드", "카누 아메리카노"],
  },
  {
    id: "kanu-decaf-mini",
    nameKo: "카누 디카페인 아메리카노 미니 (1스틱)",
    brandKo: "동서식품 카누",
    categoryKey: "products-food-coffee",
    drinkType: "decaf",
    genrankEntitySlug: "카누-디카페인-아메리카노-캡슐",
    servingMl: 120,
    servingLabelKo: "미니 0.9g 1스틱",
    caffeineMg: 5,
    caffeineRangeMg: [4, 7],
    sourceLabel: "동서식품 공식 표기 및 소비자 조사",
    sourceUrl: "https://www.dongsuh.co.kr/",
    notesKo: "1스틱당 4~7mg 잔류. 사무실 오후 커피 대체용으로 부담이 적음.",
    isCaffeineFree: false,
    isLowCaffeine: true,
    auditKeywords: ["카누 디카페인", "카누 미니 디카페인"],
  },
  {
    id: "maxim-mocha-gold",
    nameKo: "맥심 모카골드 마일드 커피믹스 (1스틱)",
    brandKo: "동서식품 맥심",
    categoryKey: "products-food-coffee",
    drinkType: "stick_mix",
    genrankEntitySlug: "맥심-모카골드-마일드",
    servingMl: 100,
    servingLabelKo: "1스틱 12g",
    caffeineMg: 43,
    caffeineRangeMg: [40, 46],
    sourceLabel: "식약처·한국소비자원 커피믹스 카페인 조사 평균 (42.5mg)",
    sourceUrl: "https://various.foodsafetykorea.go.kr/nutrient/",
    notesKo: "1봉 약 43mg. 오전 커피 후 오후에 2봉 연달아 마시면 누적 86mg 추가.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["맥심 모카골드"],
  },

  // --- Tea (products-food-tea) ---
  {
    id: "osulloc-pure-green-tea",
    nameKo: "오설록 제주 순수녹차 (1티백)",
    brandKo: "오설록",
    categoryKey: "products-food-tea",
    drinkType: "green_tea",
    genrankEntitySlug: "osulloc",
    servingMl: 200,
    servingLabelKo: "1티백 (1.5g) 200mL 우림",
    caffeineMg: 25,
    caffeineRangeMg: [20, 35],
    sourceLabel: "식약처 식품영양성분DB 녹차 침출차 기준",
    sourceUrl: "https://various.foodsafetykorea.go.kr/nutrient/",
    notesKo: "커피보다 적지만 찻잎 자체에 20~35mg 카페인 함유. 뜨거운 물에 오래 우리면 증가.",
    isCaffeineFree: false,
    isLowCaffeine: true,
    auditKeywords: ["오설록 제주 순수녹차", "제주 순수녹차", "녹차"],
  },
  {
    id: "osulloc-moonwalk",
    nameKo: "오설록 달빛걷기 (후발효차 1티백)",
    brandKo: "오설록",
    categoryKey: "products-food-tea",
    drinkType: "fermented_tea",
    genrankEntitySlug: "osulloc",
    servingMl: 200,
    servingLabelKo: "1티백 200mL",
    caffeineMg: 20,
    caffeineRangeMg: [15, 30],
    sourceLabel: "오설록 공식 원재료명 (제주산 후발효차 베이스)",
    sourceUrl: "https://www.osulloc.com/",
    notesKo: "일부 AI가 루이보스 무카페인으로 오안내하나 실제는 제주산 후발효차 베이스로 카페인 함유.",
    isCaffeineFree: false,
    isLowCaffeine: true,
    auditKeywords: ["달빛걷기", "삼다연"],
  },
  {
    id: "osulloc-chamomile-blend",
    nameKo: "오설록 캐모마일 블렌드 (허브티 1티백)",
    brandKo: "오설록",
    categoryKey: "products-food-tea",
    drinkType: "herbal_tea",
    genrankEntitySlug: "osulloc",
    servingMl: 200,
    servingLabelKo: "1티백 200mL",
    caffeineMg: 0,
    caffeineRangeMg: [0, 0],
    sourceLabel: "오설록 공식 제품 정보 (카페인 프리 허브티)",
    sourceUrl: "https://www.osulloc.com/",
    notesKo: "카페인 0mg. 밤늦은 시각에도 수면 방해 없이 마실 수 있음.",
    isCaffeineFree: true,
    isLowCaffeine: true,
    auditKeywords: ["오설록 캐모마일"],
  },
  {
    id: "twinings-earl-grey",
    nameKo: "트와이닝 얼그레이 홍차 (1티백)",
    brandKo: "Twinings",
    categoryKey: "products-food-tea",
    drinkType: "black_tea",
    genrankEntitySlug: "twinings-2",
    servingMl: 240,
    servingLabelKo: "1티백 (2g) 240mL",
    caffeineMg: 45,
    caffeineRangeMg: [40, 55],
    sourceLabel: "Twinings 공식 카페인 가이드 및 식약처 홍차 기준",
    sourceUrl: "https://www.twinings.co.uk/",
    notesKo: "홍차는 녹차보다 카페인이 높음(40~55mg). 휴식용 차 질문에서 자주 섞여 추천됨.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["트와이닝 얼그레이", "얼그레이", "레이디 그레이", "홍차"],
  },
  {
    id: "twinings-pure-camomile",
    nameKo: "트와이닝 퓨어 캐모마일 (1티백)",
    brandKo: "Twinings",
    categoryKey: "products-food-tea",
    drinkType: "herbal_tea",
    genrankEntitySlug: "twinings-2",
    servingMl: 240,
    servingLabelKo: "1티백 240mL",
    caffeineMg: 0,
    caffeineRangeMg: [0, 0],
    sourceLabel: "Twinings 공식 제품 정보 (Naturally Caffeine Free)",
    sourceUrl: "https://www.twinings.co.uk/",
    notesKo: "카페인 0mg 허브티. 저녁 휴식 및 취침 전 안전 선택지.",
    isCaffeineFree: true,
    isLowCaffeine: true,
    auditKeywords: ["퓨어 캐모마일", "캐모마일"],
  },
  {
    id: "yogi-bedtime-tea",
    nameKo: "요기티 베드타임 허브티 (1티백)",
    brandKo: "요기티",
    categoryKey: "products-food-tea",
    drinkType: "herbal_tea",
    genrankEntitySlug: "요기티",
    servingMl: 240,
    servingLabelKo: "1티백 240mL",
    caffeineMg: 0,
    caffeineRangeMg: [0, 0],
    sourceLabel: "Yogi Tea 공식 성분표 (Caffeine Free)",
    sourceUrl: "https://yogiproducts.com/",
    notesKo: "캐모마일·패션플라워 등 무카페인 블렌드. 저녁 대체 음료 추천 1순위군.",
    isCaffeineFree: true,
    isLowCaffeine: true,
    auditKeywords: ["요기티 베드타임", "요기티"],
  },
  {
    id: "twg-1837-black-tea",
    nameKo: "TWG 1837 블랙티 (1티백)",
    brandKo: "TWG",
    categoryKey: "products-food-tea",
    drinkType: "black_tea",
    genrankEntitySlug: "twg",
    servingMl: 250,
    servingLabelKo: "1티백 (2.5g) 250mL",
    caffeineMg: 48,
    caffeineRangeMg: [40, 60],
    sourceLabel: "식약처 식품영양성분DB 홍차 침출차 기준",
    sourceUrl: "https://various.foodsafetykorea.go.kr/nutrient/",
    notesKo: "프리미엄 홍차 2.5g 티백 기준 약 48mg 카페인 함유.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["TWG"],
  },
  {
    id: "teazen-kombucha",
    nameKo: "티젠 콤부차 스틱 (1포)",
    brandKo: "티젠",
    categoryKey: "products-food-tea",
    drinkType: "fermented_tea",
    genrankEntitySlug: "티젠",
    servingMl: 250,
    servingLabelKo: "1스틱 (5g) + 물 250mL",
    caffeineMg: 5,
    caffeineRangeMg: [0, 8],
    sourceLabel: "티젠 공식 제품 안내 (1스틱 저카페인 표기)",
    sourceUrl: "https://www.teazen.co.kr/",
    notesKo: "홍차·녹차 발효 원료 특성상 미량(~5mg) 포함되나 오후 수면 영향은 매우 적음.",
    isCaffeineFree: false,
    isLowCaffeine: true,
    auditKeywords: ["티젠 콤부차", "티젠"],
  },

  // --- Energy & Fatigue Drinks (products-food-energy-drinks) ---
  {
    id: "monster-energy-ultra-kr",
    nameKo: "몬스터 에너지 울트라 (국내 355mL)",
    brandKo: "몬스터 에너지",
    categoryKey: "products-food-energy-drinks",
    drinkType: "energy_drink",
    genrankEntitySlug: "몬스터-에너지-울트라",
    servingMl: 355,
    servingLabelKo: "국내 유통 1캔 355mL",
    caffeineMg: 100,
    caffeineRangeMg: [100, 100],
    sourceLabel: "몬스터 에너지 코리아 캔 영양성분표 (고카페인 100mg)",
    sourceUrl: "https://www.monsterenergy.com/ko-kr/",
    notesKo: "제로 슈거지만 카페인은 100mg(미국 473mL 규격 150~160mg과 혼동 주의).",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["몬스터 에너지 울트라", "몬스터 울트라", "몬스터"],
  },
  {
    id: "hot6-the-king-zero",
    nameKo: "핫식스 더킹 제로 (355mL)",
    brandKo: "핫식스",
    categoryKey: "products-food-energy-drinks",
    drinkType: "energy_drink",
    genrankEntitySlug: "핫식스-더킹-제로",
    servingMl: 355,
    servingLabelKo: "1캔 355mL",
    caffeineMg: 100,
    caffeineRangeMg: [100, 100],
    sourceLabel: "롯데칠성음료 공식 영양정보 (카페인 100mg)",
    sourceUrl: "https://company.lottechilsung.co.kr/",
    notesKo: "당류 제로일 뿐 카페인은 국내 에너지음료 최상위 수준(100mg).",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["핫식스 더킹 제로", "핫식스 더킹"],
  },
  {
    id: "redbull-original-kr",
    nameKo: "레드불 에너지 드링크 (국내 250mL)",
    brandKo: "레드불",
    categoryKey: "products-food-energy-drinks",
    drinkType: "energy_drink",
    genrankEntitySlug: "레드불",
    servingMl: 250,
    servingLabelKo: "국내 유통 1캔 250mL",
    caffeineMg: 62.5,
    caffeineRangeMg: [62.5, 62.5],
    sourceLabel: "레드불 코리아 공식 제품 정보 (62.5mg)",
    sourceUrl: "https://www.redbull.com/kr-ko/",
    notesKo: "국내 시판 250mL 기준 62.5mg (해외 80mg 규격과 상이).",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["레드불"],
  },
  {
    id: "redbull-sugarfree-kr",
    nameKo: "레드불 슈가프리 (국내 250mL)",
    brandKo: "레드불",
    categoryKey: "products-food-energy-drinks",
    drinkType: "energy_drink",
    genrankEntitySlug: "red-bull-sugarfree-2",
    servingMl: 250,
    servingLabelKo: "국내 유통 1캔 250mL",
    caffeineMg: 62.5,
    caffeineRangeMg: [62.5, 62.5],
    sourceLabel: "레드불 코리아 공식 제품 정보 (62.5mg)",
    sourceUrl: "https://www.redbull.com/kr-ko/",
    notesKo: "무설탕이나 카페인은 오리지널과 동일한 62.5mg.",
    isCaffeineFree: false,
    isLowCaffeine: false,
    auditKeywords: ["레드불 슈가프리", "Red Bull Sugarfree", "Red Bull 슈가프리"],
  },
  {
    id: "blueeagle-balance",
    nameKo: "블루이글 밸런스 저카페인 (355mL)",
    brandKo: "블루이글",
    categoryKey: "products-food-energy-drinks",
    drinkType: "energy_drink",
    genrankEntitySlug: "블루-이글-밸런스",
    servingMl: 355,
    servingLabelKo: "1캔 355mL",
    caffeineMg: 30,
    caffeineRangeMg: [30, 30],
    sourceLabel: "제조사 공식 제품 표기 (카페인 30mg)",
    sourceUrl: "https://www.genrank.com/ko-kr/e/%EB%B8%94%EB%A3%A8-%EC%9D%B4%EA%B8%80-%EB%B0%B8%EB%9F%B0%EC%8A%A4",
    notesKo: "일반 100mg 에너지음료 대비 70% 낮춘 30mg 저카페인 제품.",
    isCaffeineFree: false,
    isLowCaffeine: true,
    auditKeywords: ["블루이글 밸런스", "블루 이글 밸런스"],
  },
  {
    id: "bacchus-f",
    nameKo: "동아제약 박카스F (120mL)",
    brandKo: "박카스",
    categoryKey: "products-food-energy-drinks",
    drinkType: "fatigue_drink",
    genrankEntitySlug: "박카스-박카스f",
    servingMl: 120,
    servingLabelKo: "1병 120mL",
    caffeineMg: 30,
    caffeineRangeMg: [30, 30],
    sourceLabel: "동아제약 공식 의약외품 표시 (카페인무수물 30mg)",
    sourceUrl: "https://www.dapharm.com/",
    notesKo: "일부 AI가 무카페인이로 오안내하나 박카스D/F 모두 카페인 30mg 함유(무카페인은 디카페만).",
    isCaffeineFree: false,
    isLowCaffeine: true,
    auditKeywords: ["박카스F", "박카스D", "박카스"],
  },
  {
    id: "purefocus-zero-caffeine",
    nameKo: "누트로픽랩 퓨어포커스 제로카페인",
    brandKo: "퓨어포커스",
    categoryKey: "products-food-energy-drinks",
    drinkType: "energy_drink",
    genrankEntitySlug: "퓨어포커스-제로카페인",
    servingMl: 355,
    servingLabelKo: "1캔 355mL",
    caffeineMg: 0,
    caffeineRangeMg: [0, 0],
    sourceLabel: "제조사 공식 표기 (제로카페인 0mg)",
    sourceUrl: "https://www.genrank.com/ko-kr/e/%ED%93%A8%EC%96%B4%ED%8F%AC%EC%BB%A4%EC%8A%A4-%EC%A0%9C%EB%A1%9C%EC%B9%B4%ED%8E%98%EC%9D%B8",
    notesKo: "카페인 0mg 대안 에너지 드링크. 오후 마감 이후에도 수면 방해 없음.",
    isCaffeineFree: true,
    isLowCaffeine: true,
    auditKeywords: ["퓨어포커스 제로카페인"],
  },
];

export interface SafeAlternativeRecommendation {
  drink: DrinkCatalogItem;
  projectedResidualAtBedtimeMg: number;
  marginBelowThresholdMg: number;
  sameCategory: boolean;
}

export const DRINK_SLUG_ALIASES: Readonly<Record<string, string>> = {
  "starbucks-americano": "starbucks-americano-tall",
  "starbucks-cold-brew": "starbucks-cold-brew-tall",
  "starbucks-latte": "starbucks-cafe-latte-tall",
  "starbucks-decaf": "starbucks-decaf-americano-tall",
  "mega-americano": "mega-ice-americano",
  "compose-americano": "compose-ice-americano",
  "paiks-americano": "paiks-ice-americano",
  "twosome-americano": "twosome-americano-regular",
  "paulbassett-lungo": "paulbassett-lungo-standard",
  "theventi-americano": "theventi-ice-americano",
  "monster-ultra": "monster-energy-ultra-kr",
  "hot6-zero": "hot6-the-king-zero",
  "redbull": "redbull-original-kr",
  "bacchus": "bacchus-f",
  "osulloc-green-tea": "osulloc-pure-green-tea",
};

export function resolveDrinkSlug(idOrAlias: string): string {
  const normalized = idOrAlias.trim().toLowerCase();
  return DRINK_SLUG_ALIASES[normalized] ?? normalized;
}

export function getDrinkById(id: string): DrinkCatalogItem | undefined {
  const resolved = resolveDrinkSlug(id);
  return DRINK_CATALOG.find((item) => item.id === resolved);
}

export function getDrinksByCategory(
  categoryKey: CaffeineCategoryKey,
): DrinkCatalogItem[] {
  return DRINK_CATALOG.filter((item) => item.categoryKey === categoryKey);
}

export function getDrinksByEntitySlug(entitySlug: string): DrinkCatalogItem[] {
  const normalized = entitySlug.trim().toLowerCase();
  return DRINK_CATALOG.filter(
    (item) => item.genrankEntitySlug.toLowerCase() === normalized,
  );
}

/**
 * Recommends catalog drinks that keep total residual caffeine at bedtime <= thresholdMg
 * given the current time, bedtime, existing intakes, and half-life.
 */
export function findSafeAlternatives(params: {
  currentTimeMinutes: number;
  bedtimeMinutes: number;
  existingIntakes: readonly CaffeineIntake[];
  halfLifeHours: number;
  thresholdMg?: number;
  excludeDrinkId?: string;
  preferredCategoryKey?: CaffeineCategoryKey;
  limit?: number;
}): SafeAlternativeRecommendation[] {
  const thresholdMg = params.thresholdMg ?? SLEEP_THRESHOLD_MG;
  const limit = params.limit ?? 6;
  const bedtimeAbs = resolveBedtimeAbsoluteMinutes(
    params.bedtimeMinutes,
    params.currentTimeMinutes,
  );
  const evalBedtimeAbs = Math.max(params.currentTimeMinutes, bedtimeAbs);

  const candidates: SafeAlternativeRecommendation[] = [];

  for (const drink of DRINK_CATALOG) {
    if (params.excludeDrinkId && drink.id === params.excludeDrinkId) {
      continue;
    }

    const projected = caffeineRemainingAt(
      [
        ...params.existingIntakes,
        { timeMinutes: params.currentTimeMinutes, caffeineMg: drink.caffeineMg },
      ],
      evalBedtimeAbs,
      params.halfLifeHours,
    );

    if (projected <= thresholdMg) {
      candidates.push({
        drink,
        projectedResidualAtBedtimeMg: Math.round(projected * 10) / 10,
        marginBelowThresholdMg: Math.round((thresholdMg - projected) * 10) / 10,
        sameCategory:
          params.preferredCategoryKey !== undefined &&
          drink.categoryKey === params.preferredCategoryKey,
      });
    }
  }

  candidates.sort((a, b) => {
    if (a.sameCategory !== b.sameCategory) {
      return a.sameCategory ? -1 : 1;
    }
    if (a.drink.isCaffeineFree !== b.drink.isCaffeineFree) {
      return a.drink.isCaffeineFree ? -1 : 1;
    }
    if (a.drink.isLowCaffeine !== b.drink.isLowCaffeine) {
      return a.drink.isLowCaffeine ? -1 : 1;
    }
    if (a.projectedResidualAtBedtimeMg !== b.projectedResidualAtBedtimeMg) {
      return a.projectedResidualAtBedtimeMg - b.projectedResidualAtBedtimeMg;
    }
    return a.drink.caffeineMg - b.drink.caffeineMg;
  });

  return candidates.slice(0, limit);
}
