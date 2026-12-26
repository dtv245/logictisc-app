import { Card, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { NOTIFICATION_SEVERITIES, NOTIFICATION_SEVERITY_TONES } from "@/config/notificationKinds";

/** Chú giải bốn mức: mỗi mức cần xử lý trong bao lâu. */
export const NotificationSeverityGuide = () => {
  const { t } = useTranslation();
  return (
    <Card
      className="notification-center__guide"
      size="small"
      title={t("notifications.center.severityGuideTitle")}
    >
      {NOTIFICATION_SEVERITIES.map((severity) => (
        <div className="notification-center__guide-row" key={severity}>
          <StatusTag
            label={t(`notifications.center.severities.${severity}`)}
            tone={NOTIFICATION_SEVERITY_TONES[severity]}
          />
          <Typography.Text type="secondary">
            {t(`notifications.center.severityGuide.${severity}`)}
          </Typography.Text>
        </div>
      ))}
    </Card>
  );
};
