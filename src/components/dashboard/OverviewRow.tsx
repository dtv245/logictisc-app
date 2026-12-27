/** Một dòng trong danh sách của thẻ: biểu tượng, tên, dòng phụ, và nút hoặc nhãn ở cuối. */
import { Typography } from "antd";
import type { ReactNode } from "react";

import { ToneIcon } from "@/components/dashboard/ToneIcon";
import type { StatusTone } from "@/types/status.types";

interface OverviewRowProps {
  end: ReactNode;
  icon: ReactNode;
  sub?: ReactNode;
  title: ReactNode;
  tone: StatusTone;
}

export const OverviewRow = ({ end, icon, sub, title, tone }: OverviewRowProps) => (
  <li className="overview-row">
    <ToneIcon tone={tone}>{icon}</ToneIcon>
    <div className="overview-row__text">
      <div>{title}</div>
      {sub ? <Typography.Text type="secondary">{sub}</Typography.Text> : null}
    </div>
    <div className="overview-row__end">{end}</div>
  </li>
);
