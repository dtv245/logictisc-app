/** Lỗi của lệnh vừa gửi, kèm mã yêu cầu để người hỗ trợ tra được. */
import { Alert } from "antd";
import { useTranslation } from "react-i18next";

import { ApiHttpError } from "@/lib/httpError";
import { apiErrorText } from "@/utils/http/apiErrorText";

export const CommandError = ({ error }: { error: Error | null }) => {
  const { t } = useTranslation();
  if (!error) return null;
  const requestId = error instanceof ApiHttpError ? error.requestId : null;
  return (
    <Alert
      description={requestId ? `${t("bootstrap.requestId.label")}: ${requestId}` : undefined}
      message={apiErrorText(error, t, error.message)}
      showIcon
      type="error"
    />
  );
};
