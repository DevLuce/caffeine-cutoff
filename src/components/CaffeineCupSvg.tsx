"use client";

import type { DrinkType } from "@/lib/caffeine/catalog";

export interface CaffeineCupSvgProps {
  residualAtBedtimeMg: number;
  thresholdMg?: number;
  bedtimeLabel: string;
  drinkType: DrinkType;
  drinkNameKo: string;
}

const SCALE_MAX_MG = 160;

function resolveLiquidColors(drinkType: DrinkType, exceeds: boolean): {
  top: string;
  bottom: string;
  surface: string;
} {
  if (drinkType === "herbal_tea" || drinkType === "decaf") {
    return {
      top: "#5EEAD4",
      bottom: "#0F766E",
      surface: "#99F6E4",
    };
  }
  if (drinkType === "green_tea" || drinkType === "matcha") {
    return {
      top: "#86A873",
      bottom: "#4D6B42",
      surface: "#A7C496",
    };
  }
  if (drinkType === "energy_drink" || drinkType === "fatigue_drink") {
    return exceeds
      ? { top: "#E88B5A", bottom: "#B9382C", surface: "#F5B796" }
      : { top: "#D4A359", bottom: "#8F6526", surface: "#E8C68E" };
  }
  // Coffee / Black tea — warm espresso & crema
  return exceeds
    ? { top: "#B86B43", bottom: "#5C2E18", surface: "#D49670" }
    : { top: "#9C6B49", bottom: "#5C3A24", surface: "#C49A7A" };
}

export function CaffeineCupSvg({
  residualAtBedtimeMg,
  thresholdMg = 50,
  bedtimeLabel,
  drinkType,
  drinkNameKo,
}: CaffeineCupSvgProps) {
  const clamped = Math.max(0, Math.min(SCALE_MAX_MG, residualAtBedtimeMg));
  const exceeds = residualAtBedtimeMg > thresholdMg;

  // Inner cup liquid geometry: y=44 (top rim) to y=214 (bottom base) -> 170px height
  const innerTop = 48;
  const innerBottom = 212;
  const innerHeight = innerBottom - innerTop;

  const fillRatio = clamped / SCALE_MAX_MG;
  const liquidHeight = residualAtBedtimeMg > 0 ? Math.max(6, fillRatio * innerHeight) : 0;
  const liquidY = innerBottom - liquidHeight;

  const thresholdRatio = Math.min(1, thresholdMg / SCALE_MAX_MG);
  const thresholdY = innerBottom - thresholdRatio * innerHeight;

  const colors = resolveLiquidColors(drinkType, exceeds);
  const clipId = "caffeine-cup-inner-clip";
  const gradId = "caffeine-cup-liquid-grad";

  return (
    <figure className="flex flex-col items-center">
      <svg
        viewBox="0 0 260 250"
        className="h-auto w-full max-w-[240px]"
        role="img"
        aria-label={`${drinkNameKo} 섭취 시 ${bedtimeLabel} 취침 시각 체내 잔류 카페인 ${residualAtBedtimeMg}mg, 수면 경계선 ${thresholdMg}mg`}
      >
        <defs>
          <clipPath id={clipId}>
            <path d="M56 38 L174 38 L161 214 Q160 222 151 222 L79 222 Q70 222 69 214 Z" />
          </clipPath>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.top} />
            <stop offset="100%" stopColor={colors.bottom} />
          </linearGradient>
        </defs>

        {/* Subtle saucer shadow grounded on the cream table */}
        <ellipse cx="115" cy="232" rx="64" ry="8" fill="#E8E0D4" />

        {/* Back glass silhouette */}
        <path
          d="M52 34 L178 34 L164 216 Q162 226 151 226 L79 226 Q68 226 66 216 Z"
          fill="#FFFFFF"
          stroke="#CFC6B8"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Animated liquid level */}
        <g clipPath={`url(#${clipId})`}>
          <rect
            x="48"
            y={liquidY}
            width="136"
            height={liquidHeight + 16}
            fill={`url(#${gradId})`}
            style={{
              transition:
                "y 420ms cubic-bezier(0.22, 1, 0.36, 1), height 420ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          />
          {liquidHeight > 0 && (
            <ellipse
              cx="115"
              cy={liquidY}
              rx="62"
              ry="4.5"
              fill={colors.surface}
              opacity="0.85"
              style={{
                transition: "cy 420ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          )}
        </g>

        {/* Measurement ticks on glass left wall */}
        {[150, 100, 50].map((mgTick) => {
          const tickY = innerBottom - (mgTick / SCALE_MAX_MG) * innerHeight;
          return (
            <g key={mgTick}>
              <line
                x1="40"
                y1={tickY}
                x2="50"
                y2={tickY}
                stroke="#A89F91"
                strokeWidth="1.25"
              />
              <text
                x="35"
                y={tickY + 3.5}
                textAnchor="end"
                fontSize="10"
                fill="#78716C"
                className="tabular-nums"
              >
                {mgTick}
              </text>
            </g>
          );
        })}

        {/* 50mg midnight sleep boundary dashed line */}
        <line
          x1="46"
          y1={thresholdY}
          x2="188"
          y2={thresholdY}
          stroke="#312E81"
          strokeWidth="2"
          strokeDasharray="5 3"
        />
        <circle cx="188" cy={thresholdY} r="3.5" fill="#312E81" />

        {/* Right callout for 50mg boundary */}
        <text
          x="195"
          y={thresholdY - 4}
          fontSize="10.5"
          fontWeight="700"
          fill="#312E81"
        >
          수면 경계
        </text>
        <text
          x="195"
          y={thresholdY + 10}
          fontSize="11"
          fontWeight="700"
          fill="#312E81"
          className="tabular-nums"
        >
          {thresholdMg}mg
        </text>

        {/* Top glass rim highlight */}
        <ellipse
          cx="115"
          cy="34"
          rx="63"
          ry="5.5"
          fill="none"
          stroke="#CFC6B8"
          strokeWidth="1.75"
        />
        {/* Crisp vertical glass specular reflection */}
        <line
          x1="70"
          y1="52"
          x2="78"
          y2="206"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.45"
        />

        {/* Residual value badge inside/above liquid */}
        <rect
          x="74"
          y="72"
          width="82"
          height="42"
          rx="10"
          fill="#FAF8F5"
          fillOpacity="0.94"
          stroke={exceeds ? "#FECACA" : "#99F6E4"}
          strokeWidth="1.5"
        />
        <text
          x="115"
          y="89"
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          fill="#57534E"
          className="tabular-nums"
        >
          {bedtimeLabel} 잔류
        </text>
        <text
          x="115"
          y="106"
          textAnchor="middle"
          fontSize="15"
          fontWeight="800"
          fill={exceeds ? "#B9382C" : "#0F766E"}
          className="tabular-nums"
        >
          {residualAtBedtimeMg.toFixed(1)}mg
        </text>
      </svg>
    </figure>
  );
}
