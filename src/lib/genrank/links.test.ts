import { describe, expect, it } from "vitest";
import {
  genrankCategoryUrl,
  genrankEntityUrl,
  genrankQuestionUrl,
  genrankSourcesUrl,
  genrankWeekCategoryUrl,
  weekStartToIsoWeek,
} from "@/lib/genrank/links";

describe("GenRank deep-link builders", () => {
  it("converts Sunday week_start dates to exact GenRank ISO weeks", () => {
    expect(weekStartToIsoWeek("2026-12-27")).toBe("2026-53");
    expect(weekStartToIsoWeek("2026-12-20")).toBe("2026-52");
    expect(weekStartToIsoWeek("2026-12-13")).toBe("2026-51");
    expect(weekStartToIsoWeek("2027-01-03")).toBe("2027-01");
    expect(weekStartToIsoWeek("2026-53")).toBe("2026-53");
  });

  it("builds verified public category, week-category, entity, question, and sources URLs", () => {
    expect(genrankCategoryUrl("products-food-coffee")).toBe(
      "https://www.genrank.com/ko-kr/c/products-food-coffee",
    );
    expect(genrankWeekCategoryUrl("2026-12-27", "products-food-coffee")).toBe(
      "https://www.genrank.com/ko-kr/w/2026-53/c/products-food-coffee",
    );
    expect(genrankEntityUrl("스타벅스")).toBe(
      "https://www.genrank.com/ko-kr/e/%EC%8A%A4%ED%83%80%EB%B2%85%EC%8A%A4",
    );
    expect(genrankQuestionUrl("food-coffee-best-decaf-coffee")).toBe(
      "https://www.genrank.com/ko-kr/q/food-coffee-best-decaf-coffee",
    );
    expect(genrankSourcesUrl()).toBe("https://www.genrank.com/ko-kr/sources");
    expect(genrankCategoryUrl("products-food-coffee", "en-us")).toBe(
      "https://www.genrank.com/en-us/c/products-food-coffee",
    );
  });

  it("rejects empty slugs or invalid date strings", () => {
    expect(() => weekStartToIsoWeek("2026-13-45")).toThrow();
    expect(() => weekStartToIsoWeek("not-a-date")).toThrow();
    expect(() => genrankCategoryUrl("   ")).toThrow();
    expect(() => genrankEntityUrl("")).toThrow();
    expect(() => genrankQuestionUrl("")).toThrow();
  });
});
