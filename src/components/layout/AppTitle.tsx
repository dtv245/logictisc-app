import { Link } from "react-router-dom";

import { env } from "@/config/env";

/** Logo và tên app ở góc trái đầu trang; bấm để về trang đầu. */
export const AppTitle = () => (
  <Link className="app-brand" to="/">
    <svg aria-hidden="true" height={28} viewBox="0 0 32 32" width={28}>
      <rect className="app-brand__mark" height="32" rx="7" width="32" />
      <path
        d="M6 10h12v10H6zM18 13h4.5l3.5 3.6V20h-8z"
        fill="none"
        stroke="#fff"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <circle cx="11" cy="21.5" fill="#fff" r="2.5" />
      <circle cx="21.5" cy="21.5" fill="#fff" r="2.5" />
    </svg>
    <span className="app-brand__name">{env.appName}</span>
  </Link>
);
