import type { DrinkType } from "@/lib/caffeine/catalog";
import { GATE0_WEEK_START } from "@/lib/caffeine/verified-findings";

export interface WarningCardRenderData {
  drinkNameKo: string;
  servingLabelKo: string;
  drinkCaffeineMg: number;
  drinkType: DrinkType;
  drinkTimeLabel: string;
  bedtimeLabel: string;
  sensitivityLabelKo: string;
  existingCupsCount: number;
  existingTotalMg: number;
  residualAtBedtimeMg: number;
  thresholdMg: number;
  exceedsThreshold: boolean;
  safeSleepLabel: string;
  safeSleepNextDay: boolean;
  cutoffTimeLabel: string | null;
  cutoffAbsMinutes?: number | null;
  safeAlternative?: {
    nameKo: string;
    caffeineMg: number;
    projectedResidualMg: number;
  } | null;
  weekStart?: string;
}

export const WARNING_CARD_WIDTH = 1080;
export const WARNING_CARD_HEIGHT = 1350;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

/**
 * Draws a crisp 1080x1350 portrait PNG caffeine warning card directly on HTML5 Canvas
 * with zero external server or API calls.
 */
export function drawWarningCardCanvas(
  ctx: CanvasRenderingContext2D,
  data: WarningCardRenderData,
): void {
  const W = WARNING_CARD_WIDTH;
  const H = WARNING_CARD_HEIGHT;
  const fontBase =
    '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

  // Background paper
  ctx.fillStyle = "#FAF8F5";
  ctx.fillRect(0, 0, W, H);

  // Outer card frame
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 36);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#E4DDD3";
  ctx.stroke();

  // Top header bar
  ctx.save();
  // Cup-clock emblem
  ctx.strokeStyle = "#5C331C";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(86, 88);
  ctx.lineTo(122, 88);
  ctx.lineTo(118, 128);
  ctx.lineTo(90, 128);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = "#312E81";
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(88, 110);
  ctx.lineTo(120, 110);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.fillStyle = "#1C1917";
  ctx.font = `700 32px ${fontBase}`;
  ctx.fillText("AI가 추천한 오후 음료, 몇 시에 잠들까?", 142, 120);

  ctx.fillStyle = "#57534E";
  ctx.font = `500 22px ${fontBase}`;
  ctx.textAlign = "right";
  ctx.fillText(`${data.weekStart ?? GATE0_WEEK_START} 주`, W - 82, 118);
  ctx.textAlign = "left";

  // Header divider
  ctx.strokeStyle = "#ECE6DC";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(82, 156);
  ctx.lineTo(W - 82, 156);
  ctx.stroke();

  // Drink title & spec
  ctx.fillStyle = "#57534E";
  ctx.font = `600 26px ${fontBase}`;
  const metaLine = `${data.drinkTimeLabel} 섭취 · 취침 ${data.bedtimeLabel} · ${data.sensitivityLabelKo}`;
  ctx.fillText(metaLine, 82, 214);

  ctx.fillStyle = "#1C1917";
  ctx.font = `800 46px ${fontBase}`;
  const titleLines = wrapTextLines(ctx, data.drinkNameKo, W - 164, 2);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, 82, 276 + i * 58);
  });

  const specY = 276 + titleLines.length * 58 + 8;
  ctx.fillStyle = "#57534E";
  ctx.font = `500 26px ${fontBase}`;
  const cupExtra =
    data.existingCupsCount > 0
      ? ` + 오늘 앞서 마신 ${data.existingCupsCount}잔(${data.existingTotalMg}mg) 누적`
      : "";
  ctx.fillText(
    `${data.servingLabelKo} · 공식 ${data.drinkCaffeineMg}mg${cupExtra}`,
    82,
    specY,
  );

  // Center illustration block: Transparent Cup + Residual Callout
  const blockY = specY + 38;
  const blockH = 420;
  drawRoundedRect(ctx, 82, blockY, W - 164, blockH, 28);
  ctx.fillStyle = data.exceedsThreshold ? "#FEF2F2" : "#ECFDF5";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = data.exceedsThreshold ? "#FECACA" : "#99F6E4";
  ctx.stroke();

  // Draw glass cup on left side of block
  const cupCenterX = 266;
  const cupTopY = blockY + 56;
  const cupBottomY = blockY + 360;
  const cupInnerH = cupBottomY - cupTopY - 12;

  const scaleMax = 160;
  const clamped = Math.max(0, Math.min(scaleMax, data.residualAtBedtimeMg));
  const fillH =
    data.residualAtBedtimeMg > 0 ? Math.max(14, (clamped / scaleMax) * cupInnerH) : 0;
  const liquidY = cupBottomY - 6 - fillH;
  const thresholdY = cupBottomY - 6 - (data.thresholdMg / scaleMax) * cupInnerH;

  // Cup clip & liquid
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cupCenterX - 96, cupTopY);
  ctx.lineTo(cupCenterX + 96, cupTopY);
  ctx.lineTo(cupCenterX + 74, cupBottomY);
  ctx.lineTo(cupCenterX - 74, cupBottomY);
  ctx.closePath();
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.clip();

  if (fillH > 0) {
    const grad = ctx.createLinearGradient(0, liquidY, 0, cupBottomY);
    if (data.drinkType === "herbal_tea" || data.drinkType === "decaf") {
      grad.addColorStop(0, "#5EEAD4");
      grad.addColorStop(1, "#0F766E");
    } else if (data.exceedsThreshold) {
      grad.addColorStop(0, "#B86B43");
      grad.addColorStop(1, "#5C2E18");
    } else {
      grad.addColorStop(0, "#9C6B49");
      grad.addColorStop(1, "#5C3A24");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(cupCenterX - 104, liquidY, 208, fillH + 20);
  }
  ctx.restore();

  // Cup outline
  ctx.beginPath();
  ctx.moveTo(cupCenterX - 96, cupTopY);
  ctx.lineTo(cupCenterX + 96, cupTopY);
  ctx.lineTo(cupCenterX + 74, cupBottomY);
  ctx.lineTo(cupCenterX - 74, cupBottomY);
  ctx.closePath();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#CFC6B8";
  ctx.stroke();

  // 50mg dashed midnight line + high-contrast pill badge
  ctx.save();
  ctx.strokeStyle = "#312E81";
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.moveTo(cupCenterX - 110, thresholdY);
  ctx.lineTo(cupCenterX + 110, thresholdY);
  ctx.stroke();
  ctx.setLineDash([]);

  const badgeW = 132;
  const badgeH = 38;
  const badgeX = cupCenterX - badgeW / 2;
  const badgeY = thresholdY - badgeH - 10;
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 12);
  ctx.fillStyle = "rgba(250, 248, 245, 0.96)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#312E81";
  ctx.stroke();

  ctx.fillStyle = "#312E81";
  ctx.font = `700 22px ${fontBase}`;
  ctx.textAlign = "center";
  ctx.fillText(`경계 ${data.thresholdMg}mg`, cupCenterX, badgeY + 26);
  ctx.textAlign = "left";
  ctx.restore();

  // Right side of verdict block: big number + sleep time
  const rightX = 430;
  ctx.fillStyle = "#57534E";
  ctx.font = `700 28px ${fontBase}`;
  ctx.fillText(`${data.bedtimeLabel} 취침 시각 체내 잔류`, rightX, blockY + 118);

  ctx.fillStyle = data.exceedsThreshold ? "#B9382C" : "#0F766E";
  ctx.font = `800 94px ${fontBase}`;
  ctx.fillText(`${data.residualAtBedtimeMg.toFixed(1)}mg`, rightX, blockY + 224);

  ctx.fillStyle = data.exceedsThreshold ? "#7F1D1D" : "#115E59";
  ctx.font = `700 32px ${fontBase}`;
  const sleepHeadline = data.exceedsThreshold
    ? `${data.safeSleepNextDay ? "다음 날 " : ""}${data.safeSleepLabel}까지 잠들기 어려워요`
    : "수면 경계선(50mg) 아래로 안전 통과";
  const verdictLines = wrapTextLines(ctx, sleepHeadline, W - 82 - rightX - 28, 2);
  verdictLines.forEach((line, idx) => {
    ctx.fillText(line, rightX, blockY + 286 + idx * 44);
  });

  // Cutoff summary strip
  const cutoffY = blockY + blockH + 44;
  drawRoundedRect(ctx, 82, cutoffY, W - 164, 122, 24);
  ctx.fillStyle = "#FAF8F5";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#E4DDD3";
  ctx.stroke();

  ctx.fillStyle = "#57534E";
  ctx.font = `600 24px ${fontBase}`;
  ctx.fillText(`오늘 마지막 마감 시각 (${data.bedtimeLabel} 취침 · 50mg 기준)`, 116, cutoffY + 46);

  ctx.fillStyle = "#1C1917";
  ctx.font = `800 34px ${fontBase}`;
  const impossibleMorningCutoff =
    data.cutoffTimeLabel === null ||
    (typeof data.cutoffAbsMinutes === "number" && data.cutoffAbsMinutes < 360);
  const cutoffText = impossibleMorningCutoff
    ? "오늘 누적량만으로 한계 근접 — 추가 섭취 주의"
    : `${data.cutoffTimeLabel} 이전 섭취 권장`;
  ctx.fillText(cutoffText, 116, cutoffY + 94);

  // Safe Alternative Recommendation Strip
  const altY = cutoffY + 150;
  drawRoundedRect(ctx, 82, altY, W - 164, 152, 24);
  ctx.fillStyle = "#ECFDF5";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#99F6E4";
  ctx.stroke();

  ctx.fillStyle = "#0F766E";
  ctx.font = `700 24px ${fontBase}`;
  ctx.fillText(
    `지금 마셔도 ${data.bedtimeLabel}에 50mg 이하 통과하는 대체 음료`,
    116,
    altY + 48,
  );

  ctx.fillStyle = "#1C1917";
  ctx.font = `700 30px ${fontBase}`;
  if (data.safeAlternative) {
    const cumulativeTag = data.existingCupsCount > 0 ? "누적 " : "";
    const altLine = `${data.safeAlternative.nameKo} (${data.safeAlternative.caffeineMg}mg → ${data.bedtimeLabel} ${cumulativeTag}${data.safeAlternative.projectedResidualMg.toFixed(1)}mg)`;
    const altWrapped = wrapTextLines(ctx, altLine, W - 232, 2);
    altWrapped.forEach((l, i) => {
      ctx.fillText(l, 116, altY + 96 + i * 38);
    });
  } else {
    ctx.fillText("카페인 0mg 허브티(캐모마일·루이보스) 추천", 116, altY + 98);
  }

  // Footer attribution
  ctx.strokeStyle = "#ECE6DC";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(82, H - 148);
  ctx.lineTo(W - 82, H - 148);
  ctx.stroke();

  ctx.fillStyle = "#1C1917";
  ctx.font = `700 26px ${fontBase}`;
  ctx.fillText("caffeine-cutoff.vercel.app", 82, H - 96);

  ctx.fillStyle = "#312E81";
  ctx.font = `700 26px ${fontBase}`;
  ctx.textAlign = "right";
  ctx.fillText("출처: GenRank.com", W - 82, H - 96);
  ctx.textAlign = "left";
}

export async function renderWarningCardPngBlob(
  data: WarningCardRenderData,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = WARNING_CARD_WIDTH;
  canvas.height = WARNING_CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable.");
  }

  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }

  drawWarningCardCanvas(ctx, data);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("경고장 PNG 이미지를 생성하지 못했습니다."));
      }
    }, "image/png");
  });
}
