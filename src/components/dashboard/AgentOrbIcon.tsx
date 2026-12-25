import type { FC } from "react";

/** Biểu tượng quả cầu của trợ lý AI trên thẻ lô ưu tiên. */
export const AgentOrbIcon: FC<{ size?: number }> = ({ size = 20 }) => (
  <svg
    aria-hidden="true"
    className="ops-priority-orb"
    fill="none"
    height={size}
    viewBox="0 0 24 24"
    width={size}
  >
    <circle cx="12" cy="12" fill="#12131a" r="12" />
    <circle
      cx="12"
      cy="12"
      r="6.2"
      stroke="url(#ops-priority-orb-ring)"
      strokeWidth="2.4"
    />
    <circle cx="15.8" cy="8.2" fill="#facc15" r="1.4" />
    <defs>
      <linearGradient id="ops-priority-orb-ring" x1="5" x2="19" y1="6" y2="18">
        <stop offset="0%" stopColor="#a78bfa" />
        <stop offset="55%" stopColor="#6366f1" />
        <stop offset="100%" stopColor="#38bdf8" />
      </linearGradient>
    </defs>
  </svg>
);
