/** Tiến trình vận chuyển (Steps) dựng từ mốc thời gian backend; Load hủy hiển thị riêng. */
import { CloseCircleOutlined, WarningOutlined } from "@ant-design/icons";
import { Alert, Card, Steps, Typography } from "antd";
import { useTranslation } from "react-i18next";

import type { Load } from "@/types/loads/load.types";
import type { TmsRiskLevel } from "@/types/tms-flow/tmsFlow.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { buildLoadProgress } from "@/utils/loads/loadProgress";

export function LoadProgress({ load, risk }: { load: Load; risk: TmsRiskLevel }) {
  const { t } = useTranslation();
  const progress = buildLoadProgress(load, risk);

  if (progress.kind === "cancelled") {
    return (
      <Alert
        type="error"
        showIcon
        icon={<CloseCircleOutlined />}
        style={{ marginBottom: 16 }}
        data-testid="load-progress-cancelled"
        message={t("loadShow.progress.cancelledTitle")}
        description={
          progress.cancelledAt
            ? t("loadShow.progress.cancelledAt", { time: formatDateTime(progress.cancelledAt) })
            : t("loadShow.progress.cancelledUnknown")
        }
      />
    );
  }

  return (
    <Card size="small" title={t("loadShow.progress.title")} style={{ marginBottom: 16 }} data-testid="load-progress">
      <Steps
        size="small"
        current={progress.current}
        responsive
        items={progress.steps.map((step, index) => ({
          title: t(`loadShow.progress.${step.key}`),
          status: progress.atRisk && index === progress.current ? "error" : step.status,
          ...(progress.atRisk && index === progress.current ? { icon: <WarningOutlined /> } : {}),
          description: step.at ? <Typography.Text type="secondary">{formatDateTime(step.at)}</Typography.Text> : undefined,
        }))}
      />
      {progress.atRisk && (
        <Typography.Text type="warning" data-testid="load-progress-risk">
          <WarningOutlined /> {t("loadShow.progress.atRisk")}
        </Typography.Text>
      )}
    </Card>
  );
}
