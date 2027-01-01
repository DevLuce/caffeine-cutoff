"use client";

import type { CaffeineCurvePoint } from "@/lib/caffeine/pharmacokinetics";

export interface CaffeineCurveSvgProps {
  curve: readonly CaffeineCurvePoint[];
  bedtimeAbsMinutes: number;
  bedtimeLabel: string;
  residualAtBedtimeMg: number;
  safeSleepAbsMinutes: number;
  safeSleepLabel: string;
  currentTimeMinutes: number;
  thresholdMg?: number;
}

export function CaffeineCurveSvg({
  curve,
  bedtimeAbsMinutes,
  bedtimeLabel,
  residualAtBedtimeMg,
  safeSleepAbsMinutes,
  safeSleepLabel,
  currentTimeMinutes,
  thresholdMg = 50,
}: CaffeineCurveSvgProps) {
  if (curve.length < 2) return null;

  // Compact 460x220 viewBox keeps labels crisp and legible even at 320px mobile width
  const width = 460;
  const height = 220;
  const padLeft = 44;
  const padRight = 16;
  const padTop = 26;
  const padBottom = 34;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const firstMin = curve[0]?.absMinutes ?? 0;
  const lastMin = curve[curve.length - 1]?.absMinutes ?? firstMin + 1440;
  const spanMin = Math.max(60, lastMin - firstMin);

  const maxDataMg = curve.reduce((m, p) => Math.max(m, p.residualMg), 0);
  const yMax = Math.max(120, Math.ceil((maxDataMg * 1.15) / 50) * 50);

  const toX = (absMin: number) =>
    padLeft + Math.max(0, Math.min(1, (absMin - firstMin) / spanMin)) * plotW;
  const toY = (mg: number) =>
    padTop + plotH - Math.max(0, Math.min(1, mg / yMax)) * plotH;

  const linePath = curve
    .map(
      (pt, idx) =>
        `${idx === 0 ? "M" : "L"}${toX(pt.absMinutes).toFixed(1)},${toY(pt.residualMg).toFixed(1)}`,
    )
    .join(" ");

  const firstPt = curve[0]!;
  const lastPt = curve[curve.length - 1]!;
  const areaPath = `${linePath} L${toX(lastPt.absMinutes).toFixed(1)},${(padTop + plotH).toFixed(1)} L${toX(firstPt.absMinutes).toFixed(1)},${(padTop + plotH).toFixed(1)} Z`;

  const thresholdY = toY(thresholdMg);
  const bedtimeX = toX(bedtimeAbsMinutes);
  const bedtimeY = toY(residualAtBedtimeMg);
  const currentX = toX(currentTimeMinutes);

  const exceeds = residualAtBedtimeMg > thresholdMg;
  const showSafeSleepMarker =
    exceeds &&
    safeSleepAbsMinutes > bedtimeAbsMinutes &&
    safeSleepAbsMinutes <= lastMin;
  const safeSleepX = toX(safeSleepAbsMinutes);

  // X-axis ticks every 6 hours (5 clean labels, zero crowding on 320px)
  const xTicks = curve.filter((_, idx) => idx % 12 === 0);
  const yTicks = [0, thresholdMg, yMax].filter(
    (v, i, arr) => arr.indexOf(v) === i,
  );

  return (
    <div className="w-full overflow-hidden rounded-xl border border-[#e4ddd3] bg-white p-3 sm:p-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-[#1c1917]">
          24시간 체내 잔류 카페인 곡선
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#57534e] tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-3.5 border-t-2 border-dashed border-[#312e81]" />
            경계 {thresholdMg}mg
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#1c1917]">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${
                exceeds ? "bg-[#b9382c]" : "bg-[#0f766e]"
              }`}
            />
            취침 {bedtimeLabel}: {residualAtBedtimeMg.toFixed(1)}mg
          </span>
          {exceeds && (
            <span className="font-semibold text-[#0f766e]">
              50mg 이하: {safeSleepLabel}
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={`24시간 체내 잔류 카페인 변화 그래프. ${bedtimeLabel} 기준 ${residualAtBedtimeMg.toFixed(1)}mg`}
      >
        <defs>
          <linearGradient id="curve-fill-grad" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor={exceeds ? "#C83E32" : "#0F766E"}
              stopOpacity="0.18"
            />
            <stop
              offset="100%"
              stopColor={exceeds ? "#C83E32" : "#0F766E"}
              stopOpacity="0.01"
            />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {yTicks.map((val) => {
          const y = toY(val);
          return (
            <g key={val}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={val === thresholdMg ? "#312E81" : "#ECE6DC"}
                strokeWidth={val === thresholdMg ? "1.8" : "1"}
                strokeDasharray={val === thresholdMg ? "5 4" : undefined}
              />
              <text
                x={padLeft - 8}
                y={y + 4.5}
                textAnchor="end"
                fontSize="13"
                fontWeight={val === thresholdMg ? "700" : "500"}
                fill={val === thresholdMg ? "#312E81" : "#57534E"}
                className="tabular-nums"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Vertical guide: current time */}
        <line
          x1={currentX}
          y1={padTop}
          x2={currentX}
          y2={padTop + plotH}
          stroke="#B07443"
          strokeWidth="1.4"
          strokeDasharray="2 3"
        />

        {/* Vertical guide: target bedtime */}
        <line
          x1={bedtimeX}
          y1={padTop}
          x2={bedtimeX}
          y2={padTop + plotH}
          stroke="#1E293B"
          strokeWidth="1.6"
          strokeDasharray="3 3"
        />

        {/* Area + decay line */}
        <path d={areaPath} fill="url(#curve-fill-grad)" />
        <path
          d={linePath}
          fill="none"
          stroke={exceeds ? "#B9382C" : "#0F766E"}
          strokeWidth="2.8"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Safe sleep crossover marker if exceeding at bedtime */}
        {showSafeSleepMarker && (
          <g>
            <line
              x1={safeSleepX}
              y1={thresholdY}
              x2={safeSleepX}
              y2={padTop + plotH}
              stroke="#0F766E"
              strokeWidth="1.6"
              strokeDasharray="2 2"
            />
            <circle
              cx={safeSleepX}
              cy={thresholdY}
              r="5"
              fill="#0F766E"
              stroke="#FFFFFF"
              strokeWidth="1.75"
            />
            <text
              x={
                safeSleepX > width - 125
                  ? Math.max(padLeft + 8, safeSleepX - 10)
                  : safeSleepX + 10
              }
              y={Math.max(padTop + 14, thresholdY - 14)}
              fontSize="12.5"
              fontWeight="700"
              fill="#0F766E"
              textAnchor={safeSleepX > width - 125 ? "end" : "start"}
              className="tabular-nums"
            >
              50mg 이하 {safeSleepLabel}
            </text>
          </g>
        )}

        {/* Bedtime residual point */}
        <circle
          cx={bedtimeX}
          cy={bedtimeY}
          r="6"
          fill={exceeds ? "#B9382C" : "#0F766E"}
          stroke="#FFFFFF"
          strokeWidth="2"
        />
        <text
          x={Math.min(width - padRight - 36, Math.max(padLeft + 36, bedtimeX))}
          y={padTop - 8}
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="700"
          fill="#1E293B"
          className="tabular-nums"
        >
          취침 {bedtimeLabel}
        </text>

        {/* X-axis labels */}
        {xTicks.map((pt) => (
          <text
            key={pt.absMinutes}
            x={toX(pt.absMinutes)}
            y={height - 10}
            textAnchor="middle"
            fontSize="12.5"
            fontWeight="500"
            fill="#57534E"
            className="tabular-nums"
          >
            {pt.timeLabel}
          </text>
        ))}
      </svg>
    </div>
  );
}
