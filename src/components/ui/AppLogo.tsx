/** Logo xe tải của app, dùng ở đầu trang và màn đăng nhập. */
export const AppLogo = ({ size }: { size: number }) => (
  <svg aria-hidden="true" height={size} viewBox="0 0 32 32" width={size}>
    <rect fill="var(--color-primary)" height="32" rx="7" width="32" />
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
);
