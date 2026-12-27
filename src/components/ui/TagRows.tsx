/** Danh sách ngắn: mỗi dòng có tên, một câu phụ và nhãn tình trạng bên phải. */
import { Flex } from "antd";
import type { ReactNode } from "react";

import { TwoLineCell } from "@/components/ui/TwoLineCell";

export interface TagRow {
  key: string;
  main: ReactNode;
  sub?: ReactNode;
  tag?: ReactNode;
}

export const TagRows = ({ rows }: { rows: readonly TagRow[] }) => (
  <ul className="tag-rows">
    {rows.map(({ key, main, sub, tag }) => (
      <Flex align="center" className="tag-row" component="li" gap={8} justify="space-between" key={key}>
        <TwoLineCell main={main} sub={sub} />
        {tag}
      </Flex>
    ))}
  </ul>
);
