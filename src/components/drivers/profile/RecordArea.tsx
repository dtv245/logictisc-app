/** Phần thân của một thẻ hồ sơ: đang tải, không có quyền, lỗi, chưa có gì hoặc nội dung. */
import type { UseQueryResult } from "@tanstack/react-query";
import { Alert, Button, Skeleton, Typography } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ApiHttpError } from "@/lib/httpError";
import { apiErrorText } from "@/utils/http/apiErrorText";

type AreaQuery = Pick<UseQueryResult, "data" | "error" | "isError" | "isFetching" | "refetch">;

interface RecordAreaProps {
  children: ReactNode;
  /** Câu ghi khi chưa có mục nào; bỏ trống thì luôn hiện nội dung. */
  empty?: string;
  /** Nằm trong thẻ có bảng chạm hai mép. */
  inTable?: boolean;
  queries: readonly AreaQuery[];
}

export const RecordArea = ({ children, empty, inTable = false, queries }: RecordAreaProps) => {
  const className = inTable ? "table-card__state" : undefined;
  const { t } = useTranslation();
  const failed = queries.find(({ data, isError }) => isError && data === undefined);
  if (failed) {
    const status = failed.error instanceof ApiHttpError ? failed.error.statusCode : undefined;
    const isForbidden = status === 403;
    // Tài xế đã tải được rồi, nên 404 ở đây là máy chủ chưa có phần này.
    const message = status === 404 ? t("driverProfile.feedback.sectionUnavailable") : apiErrorText(failed.error, t, t("crud.loadError"));
    return (
      <Alert
        action={
          isForbidden ? null : (
            <Button loading={failed.isFetching} onClick={() => void failed.refetch()} size="small">{t("actions.retry")}</Button>
          )
        }
        className={className}
        message={isForbidden ? t("driverProfile.feedback.forbidden") : message}
        showIcon
        type={status === 404 ? "info" : "warning"}
      />
    );
  }
  if (queries.some(({ data }) => data === undefined)) return <Skeleton active className={className} paragraph={{ rows: 3 }} title={false} />;
  return empty ? <Typography.Text type="secondary">{empty}</Typography.Text> : <>{children}</>;
};
