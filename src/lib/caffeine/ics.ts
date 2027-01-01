import { formatMinutesToTime } from "@/lib/caffeine/pharmacokinetics";

export interface CutoffAlarmIcsInput {
  /** Cutoff time in minutes from 00:00 KST (0..1439). */
  cutoffTimeMinutes: number;
  /** Target bedtime in minutes from 00:00 KST (0..1439). */
  bedtimeMinutes: number;
  /** Drink display name (e.g., "스타벅스 카페 아메리카노 (Tall)"). */
  drinkNameKo: string;
  /** Drink caffeine content in mg. */
  drinkCaffeineMg: number;
  /** Sensitivity label (e.g., "표준 (반감기 5시간)"). */
  sensitivityLabelKo?: string;
  /** Minutes before cutoff to fire the reminder alarm (default 15). */
  reminderLeadMinutes?: number;
  /** Optional daily recurrence rule (RRULE:FREQ=DAILY) for habitual reminders. */
  repeatDaily?: boolean;
  /** Optional KST calendar date in YYYY-MM-DD format (defaults to current KST date). */
  dateKst?: string;
  /** Optional canonical URL to include in DESCRIPTION. */
  siteUrl?: string;
  /** Optional deterministic timestamp for testing (UTC Date). */
  now?: Date;
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/**
 * RFC 5545 Section 3.1 line folding: max 75 octets per line, continuation lines start with a single space.
 */
export function foldIcsLine(line: string): string {
  const maxOctets = 75;
  if (Buffer.byteLength(line, "utf8") <= maxOctets) {
    return line;
  }

  const chunks: string[] = [];
  let current = "";
  let currentBytes = 0;

  for (const ch of line) {
    const chBytes = Buffer.byteLength(ch, "utf8");
    if (currentBytes + chBytes > maxOctets && current.length > 0) {
      chunks.push(current);
      current = ` ${ch}`;
      currentBytes = 1 + chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current.length > 0) {
    chunks.push(current);
  }
  return chunks.join("\r\n");
}

function resolveKstDateParts(
  dateKst: string | undefined,
  now: Date,
): { year: number; month: number; day: number } {
  if (dateKst) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKst.trim());
    if (!match) {
      throw new Error(`Invalid dateKst format (expected YYYY-MM-DD): "${dateKst}"`);
    }
    return {
      year: Number.parseInt(match[1] ?? "", 10),
      month: Number.parseInt(match[2] ?? "", 10),
      day: Number.parseInt(match[3] ?? "", 10),
    };
  }

  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const kstDate = new Date(kstMs);
  return {
    year: kstDate.getUTCFullYear(),
    month: kstDate.getUTCMonth() + 1,
    day: kstDate.getUTCDate(),
  };
}

function formatLocalDateTime(
  year: number,
  month: number,
  day: number,
  totalMinutes: number,
): string {
  const baseUtc = Date.UTC(year, month - 1, day, 0, 0, 0);
  const shifted = new Date(baseUtc + Math.floor(totalMinutes) * 60_000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  const hh = String(shifted.getUTCHours()).padStart(2, "0");
  const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${y}${m}${d}T${hh}${mm}00`;
}

function formatUtcStamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

export function generateCutoffAlarmIcs(input: CutoffAlarmIcsInput): string {
  const now = input.now ?? new Date();
  const leadMinutes = Math.max(1, Math.min(180, Math.round(input.reminderLeadMinutes ?? 15)));
  const { year, month, day } = resolveKstDateParts(input.dateKst, now);

  const normalizedCutoff = ((Math.floor(input.cutoffTimeMinutes) % 1440) + 1440) % 1440;
  const startStamp = formatLocalDateTime(year, month, day, normalizedCutoff);
  const endStamp = formatLocalDateTime(year, month, day, normalizedCutoff + 15);
  const dtStamp = formatUtcStamp(now);

  const cutoffLabel = formatMinutesToTime(normalizedCutoff).timeLabel;
  const bedtimeLabel = formatMinutesToTime(input.bedtimeMinutes).timeLabel;
  const dateKey = `${year}${String(month).padStart(2, "0")}${String(day).padStart(2, "0")}`;
  const uid = `caffeine-cutoff-${dateKey}-${normalizedCutoff}@caffeine-cutoff.app`;

  const summary = input.repeatDaily
    ? `매일 마지막 커피 마감 (${cutoffLabel}) — ${input.drinkNameKo}`
    : `오늘의 마지막 커피 마감 (${cutoffLabel}) — ${input.drinkNameKo}`;
  const descParts = [
    `${bedtimeLabel} 취침 기준 체내 잔류 카페인을 50mg 이하로 유지하려면 ${cutoffLabel} 이전에 ${input.drinkNameKo} (${input.drinkCaffeineMg}mg) 섭취를 마쳐야 합니다.`,
    input.sensitivityLabelKo ? `적용 반감기: ${input.sensitivityLabelKo}` : null,
    `마감 ${leadMinutes}분 전에 알림이 울립니다. 마감 이후에는 디카페인·허브티로 전환하세요.`,
    input.siteUrl ? `자세히 보기: ${input.siteUrl}` : null,
  ].filter((part): part is string => part !== null);

  const rawLines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CaffeineCutoff//몇 시에 잠들까//KO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE",
    "TZID:Asia/Seoul",
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    "TZOFFSETFROM:+0900",
    "TZOFFSETTO:+0900",
    "TZNAME:KST",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=Asia/Seoul:${startStamp}`,
    `DTEND;TZID=Asia/Seoul:${endStamp}`,
    ...(input.repeatDaily ? ["RRULE:FREQ=DAILY"] : []),
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descParts.join("\n"))}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `TRIGGER:-PT${leadMinutes}M`,
    `DESCRIPTION:${escapeIcsText(`카페인 마감 ${leadMinutes}분 전입니다 (${cutoffLabel} 마감)`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${rawLines.map(foldIcsLine).join("\r\n")}\r\n`;
}
