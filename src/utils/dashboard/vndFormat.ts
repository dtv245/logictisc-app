/** Short VND labels for the dashboard economic section (amounts are VND). */

/** "6.00 tỷ ₫" from 1 billion up, otherwise "298 tr ₫". */
export const formatVndShort = (vnd: number): string =>
  vnd >= 1_000_000_000
    ? `${(vnd / 1_000_000_000).toFixed(2)} tỷ ₫`
    : `${(vnd / 1_000_000).toFixed(0)} tr ₫`;

/** Chart-axis labels use one unit, triệu đồng, at every magnitude. */
export const formatVndAxis = (vnd: number): string => `${(vnd / 1_000_000).toFixed(0)} tr đ`;
