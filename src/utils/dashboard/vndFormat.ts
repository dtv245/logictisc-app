/** Short VND labels for the dashboard economic section (amounts are VND). */

/**
 * "6.00 tỷ ₫" from 1 billion, "298 tr ₫" from 1 million, otherwise the full
 * amount ("400.000 ₫"). Magnitude decides the unit, so a loss keeps its unit
 * ("-1.50 tỷ ₫", not "-1500 tr ₫").
 */
export const formatVndShort = (vnd: number): string => {
  const magnitude = Math.abs(vnd);
  if (magnitude >= 1_000_000_000) return `${(vnd / 1_000_000_000).toFixed(2)} tỷ ₫`;
  if (magnitude >= 1_000_000) return `${(vnd / 1_000_000).toFixed(0)} tr ₫`;
  // `|| 0` turns -0 (from rounding a tiny loss) into 0.
  return `${(Math.round(vnd) || 0).toLocaleString("vi-VN")} ₫`;
};

/** Chart-axis labels use one unit, triệu đồng, at every magnitude. */
export const formatVndAxis = (vnd: number): string => `${(vnd / 1_000_000).toFixed(0)} tr đ`;
