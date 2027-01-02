/** Những xe app không xếp được: vướng gì và làm gì để dùng được. Câu lạ của backend thì hiện nguyên văn. */
import { Collapse, Typography } from "antd";
import { useTranslation } from "react-i18next";

import type { ExcludedTruck } from "@/utils/tms-flow/dispatchEvidence";

interface DispatchExcludedCardProps {
  excluded: readonly ExcludedTruck[];
  /** Chưa có xe nào được xếp thì phần này là câu trả lời chính nên mở sẵn. */
  isOpen: boolean;
}

export const DispatchExcludedCard = ({ excluded, isOpen }: DispatchExcludedCardProps) => {
  const { t } = useTranslation();
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.excluded.${key}`, values);

  return (
    <Collapse
      className="panel-collapse"
      defaultActiveKey={isOpen ? ["excluded"] : []}
      items={[{
        key: "excluded",
        label: text("title", { count: excluded.length }),
        children: (
          <ul className="plain-list panel-rows">
            {excluded.map(({ reason, subject, text: original }) => (
              <li key={original}>
                {subject ? <strong>{subject}</strong> : null}
                <span>{reason ? text(`reasons.${reason}`) : original}</span>
                {reason ? <Typography.Text type="secondary">{text(`fixes.${reason}`)}</Typography.Text> : null}
              </li>
            ))}
          </ul>
        ),
      }]}
      // Đổi giữa có và không có đề xuất thì mở lại theo mặc định mới.
      key={isOpen ? "open" : "closed"}
    />
  );
};
