import { describe, expect, it } from "vitest";
import { foldIcsLine, generateCutoffAlarmIcs } from "@/lib/caffeine/ics";
import { parseTimeToMinutes } from "@/lib/caffeine/pharmacokinetics";

describe("RFC 5545 .ics alarm generator", () => {
  it("generates a valid KST VCALENDAR with 15-minute VALARM and CRLF endings", () => {
    const ics = generateCutoffAlarmIcs({
      cutoffTimeMinutes: parseTimeToMinutes("15:04"),
      bedtimeMinutes: parseTimeToMinutes("23:00"),
      drinkNameKo: "스타벅스 카페 아메리카노 (Tall)",
      drinkCaffeineMg: 150,
      sensitivityLabelKo: "표준 (반감기 5시간)",
      reminderLeadMinutes: 15,
      dateKst: "2027-01-02",
      siteUrl: "https://caffeine-cutoff.example/drink/starbucks-americano-tall",
      now: new Date("2027-01-02T03:00:00.000Z"),
    });

    expect(ics.endsWith("\r\n")).toBe(true);
    // No bare LF without preceding CR
    expect(ics.replace(/\r\n/g, "")).not.toContain("\n");

    const lines = ics.split("\r\n").filter((l) => l.length > 0);
    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(lines[lines.length - 1]).toBe("END:VCALENDAR");
    expect(ics).toContain("TZID:Asia/Seoul");
    expect(ics).toContain("DTSTART;TZID=Asia/Seoul:20270102T150400");
    expect(ics).toContain("DTEND;TZID=Asia/Seoul:20270102T151900");
    expect(ics).toContain("DTSTAMP:20270102T030000Z");
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics).toContain("ACTION:DISPLAY");
    expect(ics).toContain("TRIGGER:-PT15M");

    // Verify RFC 5545 75-octet folding on every physical line
    for (const line of lines) {
      expect(Buffer.byteLength(line, "utf8")).toBeLessThanOrEqual(75);
    }
  });

  it("escapes special RFC 5545 characters and supports custom reminder lead times", () => {
    const ics = generateCutoffAlarmIcs({
      cutoffTimeMinutes: parseTimeToMinutes("13:00"),
      bedtimeMinutes: parseTimeToMinutes("23:00"),
      drinkNameKo: "테스트, 음료; 특수\\이름",
      drinkCaffeineMg: 200,
      reminderLeadMinutes: 30,
      dateKst: "2027-01-03",
      now: new Date("2027-01-03T01:00:00.000Z"),
    });

    const unfolded = ics.replace(/\r\n /g, "");
    expect(unfolded).toContain("TRIGGER:-PT30M");
    expect(unfolded).toContain("테스트\\, 음료\\; 특수\\\\이름");
  });

  it("emits RRULE:FREQ=DAILY when repeatDaily is enabled", () => {
    const ics = generateCutoffAlarmIcs({
      cutoffTimeMinutes: parseTimeToMinutes("15:04"),
      bedtimeMinutes: parseTimeToMinutes("23:00"),
      drinkNameKo: "스타벅스 카페 아메리카노 (Tall)",
      drinkCaffeineMg: 150,
      repeatDaily: true,
      dateKst: "2027-01-02",
      now: new Date("2027-01-02T03:00:00.000Z"),
    });

    expect(ics).toContain("RRULE:FREQ=DAILY");
    expect(ics).toContain("매일 마지막 커피 마감");
  });

  it("folds long multibyte Korean strings without exceeding 75 octets per line", () => {
    const longLine = `SUMMARY:${"가나다라마바사아자차카타파하".repeat(4)}`;
    const folded = foldIcsLine(longLine);
    const parts = folded.split("\r\n");
    expect(parts.length).toBeGreaterThan(2);
    for (const part of parts) {
      expect(Buffer.byteLength(part, "utf8")).toBeLessThanOrEqual(75);
    }
    expect(folded.replace(/\r\n /g, "")).toBe(longLine);
  });
});
