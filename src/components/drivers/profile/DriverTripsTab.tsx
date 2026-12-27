/** Các chuyến trong một tháng của tài xế, theo xe người đó đang giữ. */
import { Alert, Button, Card, DatePicker, Flex, Skeleton, Typography } from "antd";
import dayjs from "dayjs";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { DriverTripsTable } from "@/components/drivers/profile/DriverTripsTable";
import type { DriverTrips } from "@/hooks/drivers/useDriverTrips";
import { useTruckFormat } from "@/hooks/trucks/useTruckFormat";
import { tripsOfMonth } from "@/utils/drivers/driverTrips";

/** Đang tải, lỗi, chưa có xe hoặc bảng chuyến. */
export const DriverTripsArea = ({ children, trips }: { children: ReactNode; trips: DriverTrips }) => {
  const { t } = useTranslation();
  if (trips.isLoading) return <Skeleton active className="table-card__state" paragraph={{ rows: 3 }} title={false} />;
  if (!trips.canList || !trips.assigned) {
    return (
      <Alert
        className="table-card__state"
        message={t(`driverProfile.trips.${trips.canList ? "noTruck" : "forbidden"}`)}
        showIcon
        type="info"
      />
    );
  }
  if (trips.isError) {
    return (
      <Alert
        action={<Button onClick={trips.refetch} size="small">{t("actions.retry")}</Button>}
        className="table-card__state"
        message={t("driverProfile.trips.error")}
        showIcon
        type="warning"
      />
    );
  }
  return <>{children}</>;
};

export const DriverTripsTab = ({ trips }: { trips: DriverTrips }) => {
  const { t } = useTranslation();
  const { number } = useTruckFormat();
  const [month, setMonth] = useState(() => dayjs().startOf("month"));
  const { emptyKm, items, km } = tripsOfMonth(trips.trips, month.toDate());

  return (
    <Card
      className="table-card"
      extra={
        <DatePicker
          allowClear={false}
          aria-label={t("driverProfile.trips.month")}
          disabledDate={(date) => date.isAfter(dayjs(), "month")}
          format="MM/YYYY"
          onChange={(value) => setMonth(value ?? dayjs())}
          picker="month"
          value={month}
        />
      }
      title={
        <Flex align="baseline" gap={8} wrap>
          {t("driverProfile.trips.title")}
          {items.length > 0 ? (
            <Typography.Text style={{ fontWeight: "normal" }} type="secondary">
              {t("driverProfile.trips.total", {
                count: items.length, empty: number(emptyKm), km: number(km),
              })}
            </Typography.Text>
          ) : null}
        </Flex>
      }
    >
      <DriverTripsArea trips={trips}>
        <DriverTripsTable empty={t("driverProfile.trips.empty")} trips={items} />
        <Typography.Paragraph className="table-card__note" type="secondary">
          {t("driverProfile.trips.byTruck", { plate: trips.assigned?.vehicle.plate })}
        </Typography.Paragraph>
      </DriverTripsArea>
    </Card>
  );
};
