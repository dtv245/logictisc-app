import { Alert, Button, Tag } from "antd";
import { useTranslation } from "react-i18next";
import type { Dispatch, SetStateAction } from "react";

import { getExpiryTagColor } from "@/utils/drivers/driverDetailFormatters";
import styles from "@/components/drivers/profile/DriverDetailPage.module.css";
import type { DriverExpiringItemView } from "@/types/drivers/driver-profile.types";

interface DriverExpiryAlertProps {
  expired: boolean;
  expiryAlerts: DriverExpiringItemView[];
  setActiveTab: Dispatch<SetStateAction<string>>;
  timezone: string;
}

/** Cảnh báo giấy tờ sắp hết hạn hoặc đã hết hạn. */
export const DriverExpiryAlert = ({
  expired,
  expiryAlerts,
  setActiveTab,
  timezone,
}: DriverExpiryAlertProps) => {
  const { i18n } = useTranslation();

  return (
    <Alert
      action={
        <Button onClick={() => setActiveTab("licenses")} size="small">
          Kiểm tra giấy tờ
        </Button>
      }
      description={
        <div className={styles.expiryAlertList}>
          {expiryAlerts.map((item) => {
            const formattedDate = new Intl.DateTimeFormat(i18n.language, {
              dateStyle: "short",
              timeZone: timezone,
            }).format(new Date(item.expiryDate));
            const daysLabel =
              item.daysUntilExpiry < 0
                ? `Quá hạn ${Math.abs(item.daysUntilExpiry)} ngày`
                : item.daysUntilExpiry === 0
                  ? "Hết hạn hôm nay"
                  : `Còn ${item.daysUntilExpiry} ngày`;
            return (
              <span
                className={styles.expiryChip}
                key={`${item.type}-${item.itemId}`}
              >
                <strong>{item.itemName}</strong>
                <Tag
                  color={getExpiryTagColor(item.expiryStatus)}
                  style={{ margin: 0 }}
                >
                  {formattedDate} · {daysLabel}
                </Tag>
              </span>
            );
          })}
        </div>
      }
      message={
        expired
          ? "Có giấy tờ đã hết hạn cần xử lý ngay"
          : "Giấy tờ sắp hết hạn trong 30 ngày tới"
      }
      showIcon
      type={expired ? "error" : "warning"}
    />
  );
};
