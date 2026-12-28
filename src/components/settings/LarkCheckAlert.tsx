import { Alert } from "antd";
import { useTranslation } from "react-i18next";

import type { LarkCheck } from "@/types/lark/larkSettings.types";

/** Kết quả của "Kiểm tra kết nối": hỏng phần nào thì nói rõ phần đó và cách sửa. */
export const LarkCheckAlert = ({ checks }: { checks: readonly LarkCheck[] }) => {
  const { t } = useTranslation();
  const broken = checks.filter(({ isOk }) => !isOk);
  if (!broken.length) return <Alert closable message={t("larkSettings.check.ok")} showIcon type="success" />;

  return (
    <Alert
      closable
      description={
        <ul>
          {broken.map(({ detail, part }) => (
            <li key={part}>
              {t(`larkSettings.check.parts.${part}`)}
              {detail ? ` (${detail})` : null}
            </li>
          ))}
        </ul>
      }
      message={t("larkSettings.check.failed", { count: broken.length })}
      showIcon
      type="error"
    />
  );
};
