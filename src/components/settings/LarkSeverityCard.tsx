import { Card, Flex, Typography } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { StatusTag } from "@/components/ui/StatusTag";
import { NOTIFICATION_SEVERITIES, NOTIFICATION_SEVERITY_TONES } from "@/config/notificationKinds";
import { routes } from "@/constants/routes";
import type { LarkSettings } from "@/types/lark/larkSettings.types";

/** Mỗi mức thông báo có màu đầu thẻ nào và được gửi lúc nào. */
export const LarkSeverityCard = ({ windows }: { windows: LarkSettings["bot"]["windows"] }) => {
  const { t } = useTranslation();
  return (
    <Card
      extra={<Link to={routes.resources.notifications.list}>{t("larkSettings.colors.all")}</Link>}
      title={t("larkSettings.colors.title")}
    >
      <Flex gap={14} vertical>
        {NOTIFICATION_SEVERITIES.map((severity) => (
          <Flex align="center" gap={12} justify="space-between" key={severity}>
            <StatusTag label={t(`notifications.center.severities.${severity}`)} tone={NOTIFICATION_SEVERITY_TONES[severity]} />
            <Typography.Text type="secondary">
              {t(`larkSettings.colors.${severity}`)}, {t(`larkSettings.windows.${windows[severity]}`)}
            </Typography.Text>
          </Flex>
        ))}
      </Flex>
    </Card>
  );
};
