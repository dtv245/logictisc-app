/** Ô bảng hai dòng: dòng chính, dưới là dòng phụ nhỏ và nhạt màu hơn. */
import type { ReactNode } from "react";

interface TwoLineCellProps {
  main: ReactNode;
  sub?: ReactNode;
}

export const TwoLineCell = ({ main, sub }: TwoLineCellProps) => (
  <div className="two-line-cell">
    <div>{main}</div>
    {sub ? <div className="two-line-cell__sub">{sub}</div> : null}
  </div>
);
