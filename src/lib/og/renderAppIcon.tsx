import { ImageResponse } from "next/og";

export function renderAppIconPng(size: number): ImageResponse {
  const radius = Math.round(size * 0.22);
  const strokeOuter = Math.max(2, Math.round(size * 0.02));
  const svgSize = Math.round(size * 0.78);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FAF8F5",
          borderRadius: `${radius}px`,
          border: `${strokeOuter}px solid #E4DDD3`,
        }}
      >
        <svg
          width={svgSize}
          height={svgSize}
          viewBox="0 0 64 64"
          fill="none"
        >
          <path
            d="M12 10h30l-3.6 37a5.5 5.5 0 0 1-5.5 5H21.1a5.5 5.5 0 0 1-5.5-5L12 10Z"
            fill="#FFFFFF"
            stroke="#5C331C"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <path
            d="M14.8 32h24.4l-1.8 14.5a3.2 3.2 0 0 1-3.2 2.9H19.8a3.2 3.2 0 0 1-3.2-2.9L14.8 32Z"
            fill="#8C512D"
          />
          <line
            x1="9"
            y1="32"
            x2="46"
            y2="32"
            stroke="#312E81"
            strokeWidth="3.2"
            strokeDasharray="4 3"
            strokeLinecap="round"
          />
          <circle
            cx="47"
            cy="44"
            r="12"
            fill="#FAF8F5"
            stroke="#312E81"
            strokeWidth="3.6"
          />
          <path
            d="M47 38v6.2l4.2 2.4"
            stroke="#312E81"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    {
      width: size,
      height: size,
    },
  );
}
