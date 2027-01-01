/**
 * Hiển thị trạng thái 404 và điều hướng về trang đầu.
 */

import { Button, Result } from "antd";
import { useGo } from "@refinedev/core";
import { MapPinOff } from "lucide-react";
import { useTranslation } from "react-i18next";

import { routes } from "@/constants/routes";

export const NotFoundPage = () => {
  const go = useGo();
  const { t } = useTranslation();

  return (
    <div className="system-status-page">
      <Result
        className="system-status-result"
        icon={<MapPinOff aria-hidden size={56} strokeWidth={1.5} />}
        title="404"
        subTitle={t("errors.notFound")}
        extra={
          <Button
            className="system-status-btn"
            size="large"
            type="primary"
            onClick={() => go({ to: routes.home, type: "replace" })}
          >
            {t("common.goHome")}
          </Button>
        }
      />
    </div>
  );
};
