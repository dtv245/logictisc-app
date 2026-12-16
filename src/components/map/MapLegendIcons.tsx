import type { FC } from "react";

interface LegendPinProps {
  label: string;
  type: "origin" | "destination";
  size?: number;
}

export const LegendPin: FC<LegendPinProps> = ({ label, type, size = 18 }) => {
  const isOrigin = type === "origin";
  const bg = isOrigin ? "#188038" : "#ea4335";

  return (
    <span
      className={`map-legend__pin map-legend__pin--${type}`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: "50%",
        backgroundColor: bg,
        color: "#ffffff",
        fontSize: size * 0.62,
        fontWeight: 800,
        lineHeight: 1,
        border: "1.5px solid #ffffff",
        boxShadow: "0 1px 4px rgba(0,0,0,0.25)",
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      {label}
    </span>
  );
};

interface LegendTruckProps {
  variant?: "selected" | "moving" | "idle";
  size?: number;
}

export const LegendTruck: FC<LegendTruckProps> = ({ variant = "selected", size = 20 }) => {
  const color =
    variant === "moving" ? "#10b981" : variant === "idle" ? "#64748b" : "#1a73e8";

  const height = Math.round(size * 0.7);

  return (
    <span
      className={`map-legend__truck map-legend__truck--${variant}`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      <svg
        width={size}
        height={height}
        viewBox="0 0 24 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ display: "block" }}
      >
        {/* Thân thùng xe */}
        <rect x="1" y="2" width="13" height="10" rx="1" fill={color} />
        {/* Cabin xe */}
        <path
          d="M14 5H18.5C18.8978 5 19.2794 5.15804 19.5607 5.43934L21.5607 7.43934C21.842 7.72064 22 8.10218 22 8.5V12H14V5Z"
          fill={color}
        />
        {/* Cửa kính cabin */}
        <path d="M15 6H18.2L20.2 8H15V6Z" fill="#ffffff" fillOpacity="0.8" />
        {/* Bánh xe sau */}
        <circle cx="5" cy="13" r="2.5" fill="#0f172a" stroke="#ffffff" strokeWidth="1" />
        {/* Bánh xe trước */}
        <circle cx="18" cy="13" r="2.5" fill="#0f172a" stroke="#ffffff" strokeWidth="1" />
      </svg>
    </span>
  );
};

export const LegendRouteLine: FC<{ color?: string }> = ({ color = "#1a73e8" }) => (
  <span
    className="map-legend__line"
    style={{
      display: "inline-block",
      width: 22,
      height: 4,
      borderRadius: 2,
      backgroundColor: color,
      boxShadow: "0 1px 3px rgba(0,0,0,0.18)",
      flexShrink: 0,
    }}
    aria-hidden="true"
  />
);
