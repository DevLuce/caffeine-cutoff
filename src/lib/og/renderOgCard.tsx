import { ImageResponse } from "next/og";
import { GATE0_WEEK_START } from "@/lib/caffeine/verified-findings";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const BOLD_FONT_URL =
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/public/static/Pretendard-Bold.otf";
const REGULAR_FONT_URL =
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/public/static/Pretendard-Regular.otf";

let cachedFontsPromise: Promise<
  Array<{ name: string; data: ArrayBuffer; weight: 400 | 700; style: "normal" }>
> | null = null;

async function loadOgFonts() {
  if (!cachedFontsPromise) {
    cachedFontsPromise = (async () => {
      try {
        const [boldRes, regRes] = await Promise.all([
          fetch(BOLD_FONT_URL, { signal: AbortSignal.timeout(5000) }),
          fetch(REGULAR_FONT_URL, { signal: AbortSignal.timeout(5000) }),
        ]);
        const fonts: Array<{
          name: string;
          data: ArrayBuffer;
          weight: 400 | 700;
          style: "normal";
        }> = [];
        if (boldRes.ok) {
          fonts.push({
            name: "Pretendard",
            data: await boldRes.arrayBuffer(),
            weight: 700,
            style: "normal",
          });
        }
        if (regRes.ok) {
          fonts.push({
            name: "Pretendard",
            data: await regRes.arrayBuffer(),
            weight: 400,
            style: "normal",
          });
        }
        return fonts;
      } catch {
        return [];
      }
    })();
  }
  return cachedFontsPromise;
}

export interface OgCardPayload {
  title: string;
  titleLines?: readonly string[];
  subtitle: string;
  metricValue: string;
  metricCaption: string;
  metricCaptionLines?: readonly string[];
  tone: "danger" | "safe" | "midnight";
  footerNote?: string;
}

export async function renderOgCard(payload: OgCardPayload): Promise<ImageResponse> {
  const fonts = await loadOgFonts();
  const accentBg =
    payload.tone === "danger"
      ? "#FEF2F2"
      : payload.tone === "safe"
        ? "#ECFDF5"
        : "#EEF2FF";
  const accentBorder =
    payload.tone === "danger"
      ? "#FECACA"
      : payload.tone === "safe"
        ? "#99F6E4"
        : "#C7D2FE";
  const accentColor =
    payload.tone === "danger"
      ? "#B9382C"
      : payload.tone === "safe"
        ? "#0F766E"
        : "#312E81";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FAF8F5",
          color: "#1C1917",
          padding: "52px 60px",
          fontFamily: "Pretendard, sans-serif",
        }}
      >
        {/* Top bar with crisp cup-clock vector mark */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "2px solid #E4DDD3",
            paddingBottom: "20px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <svg width="36" height="36" viewBox="0 0 28 28" fill="none">
              <path
                d="M6.5 6.5h12.5l-1.35 14.2a2.5 2.5 0 0 1-2.49 2.3H10.34a2.5 2.5 0 0 1-2.49-2.3L6.5 6.5Z"
                stroke="#5C331C"
                strokeWidth="2"
                strokeLinejoin="round"
                fill="#FFFFFF"
              />
              <path
                d="M7.5 14.5h10.5"
                stroke="#312E81"
                strokeWidth="2"
                strokeDasharray="2 2"
                strokeLinecap="round"
              />
              <circle
                cx="21"
                cy="19.5"
                r="5"
                fill="#FAF8F5"
                stroke="#312E81"
                strokeWidth="2"
              />
              <path
                d="M21 17v2.6l1.7 1"
                stroke="#312E81"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span style={{ fontSize: "26px", fontWeight: 700, color: "#1C1917" }}>
              몇 시에 잠들까?
            </span>
          </div>
          <span style={{ fontSize: "20px", fontWeight: 400, color: "#57534E" }}>
            {payload.footerNote ?? `출처: GenRank.com (${GATE0_WEEK_START} 주)`}
          </span>
        </div>

        {/* Main body */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "44px",
            marginTop: "20px",
            marginBottom: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              gap: "18px",
            }}
          >
            {payload.titleLines ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  fontSize: "48px",
                  fontWeight: 700,
                  lineHeight: 1.24,
                  letterSpacing: "-0.02em",
                  color: "#1C1917",
                }}
              >
                {payload.titleLines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </div>
            ) : (
              <div
                style={{
                  fontSize: "48px",
                  fontWeight: 700,
                  lineHeight: 1.22,
                  letterSpacing: "-0.02em",
                  color: "#1C1917",
                  wordBreak: "keep-all",
                }}
              >
                {payload.title}
              </div>
            )}
            <div
              style={{
                fontSize: "23px",
                fontWeight: 400,
                lineHeight: 1.48,
                color: "#57534E",
                wordBreak: "keep-all",
              }}
            >
              {payload.subtitle}
            </div>
          </div>

          <div
            style={{
              width: "356px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "flex-start",
              backgroundColor: accentBg,
              border: `2px solid ${accentBorder}`,
              borderRadius: "24px",
              padding: "36px 32px",
              gap: "14px",
            }}
          >
            <span
              style={{
                fontSize: "64px",
                fontWeight: 700,
                lineHeight: 1.05,
                color: accentColor,
              }}
            >
              {payload.metricValue}
            </span>
            {payload.metricCaptionLines ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  fontSize: "22px",
                  fontWeight: 700,
                  lineHeight: 1.38,
                  color: "#1C1917",
                }}
              >
                {payload.metricCaptionLines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </div>
            ) : (
              <span
                style={{
                  fontSize: "22px",
                  fontWeight: 700,
                  lineHeight: 1.38,
                  color: "#1C1917",
                  wordBreak: "keep-all",
                }}
              >
                {payload.metricCaption}
              </span>
            )}
          </div>
        </div>

        {/* Bottom strip */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #E4DDD3",
            paddingTop: "18px",
            fontSize: "20px",
            color: "#57534E",
          }}
        >
          <span>약동학 반감기 50mg 취침 경계선 계산기</span>
          <span style={{ color: "#312E81", fontWeight: 700 }}>
            GenRank.com 실측 원문 대조
          </span>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      ...(fonts.length > 0 ? { fonts } : {}),
    },
  );
}
