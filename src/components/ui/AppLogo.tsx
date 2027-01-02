/** Logo mũi tên dẫn đường của app, dùng ở menu trái và màn đăng nhập. */
export const AppLogo = ({ size }: { size: number }) => (
  <svg aria-hidden="true" height={size} viewBox="0 0 32 32" width={size}>
    <rect fill="var(--color-primary)" height="32" rx="8" width="32" />
    <path
      d="M9.25 15.25 23.5 8.5l-6.75 14.25-1.5-6z"
      fill="none"
      stroke="#fff"
      strokeLinejoin="round"
      strokeWidth="1.6"
    />
  </svg>
);
