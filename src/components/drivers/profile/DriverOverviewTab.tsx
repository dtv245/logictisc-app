/** Tổng quan hồ sơ tài xế: điều kiện nhận chuyến, chuyến gần đây, vị trí và giờ làm. */
import { Card, Col, Descriptions, Flex, Row, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { DriverConditionsCard } from "@/components/drivers/profile/DriverConditionsCard";
import { DriverTripsArea } from "@/components/drivers/profile/DriverTripsTab";
import { DriverTripsTable } from "@/components/drivers/profile/DriverTripsTable";
import { RecordArea } from "@/components/drivers/profile/RecordArea";
import { TruckMap } from "@/components/map/TruckMap";
import { MONTHLY_OVERTIME_MINUTES, WEEKLY_WORK_MINUTES } from "@/constants/workHours";
import { useDriverAccess } from "@/hooks/drivers/useDriverAccess";
import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import type { DriverHours } from "@/hooks/drivers/useDriverHours";
import type { DriverReadiness } from "@/hooks/drivers/useDriverReadiness";
import type { DriverTrips } from "@/hooks/drivers/useDriverTrips";
import { useTruckFormat } from "@/hooks/trucks/useTruckFormat";
import type { OpenRecordAction } from "@/types/drivers/driverRecordAction.types";
import { recentTrips } from "@/utils/drivers/driverTrips";

const RECENT = 4;

interface DriverOverviewTabProps {
  hours: DriverHours;
  onAction: OpenRecordAction;
  readiness: DriverReadiness;
  trips: DriverTrips;
}

const HoursCard = ({ hours, readiness }: Pick<DriverOverviewTabProps, "hours" | "readiness">) => {
  const { t } = useTranslation();
  const { clock, duration } = useDriverFormat();
  const { month, week } = hours.data ?? {};
  const { todayShift } = hours;
  const leave = readiness.data?.status?.leaveBalanceDays;
  const text = (key: string, values?: Record<string, number | string>) => t(`driverProfile.hours.${key}`, values);

  const today = () => {
    if (!todayShift) return t("drivers.today.absent");
    if (todayShift.checkOutAt) return t("drivers.today.worked", { duration: duration(todayShift.netWorkMinutes) });
    return t("drivers.today.checkedIn", { time: clock(todayShift.checkInAt) });
  };
  const items = [
    { key: "today", children: today() },
    {
      key: "week",
      children: text("of", { limit: duration(WEEKLY_WORK_MINUTES), value: duration(week?.summary.totalNetWorkMinutes ?? 0) }),
    },
    {
      key: "overtime",
      children: text("of", { limit: duration(MONTHLY_OVERTIME_MINUTES), value: duration(month?.summary.totalOvertimeMinutes ?? 0) }),
    },
    { key: "leave", children: leave == null ? "—" : text("days", { count: Number(leave) }) },
  ];

  return (
    <Card title={text("title")}>
      <RecordArea queries={[hours]}>
        <Descriptions
          className="resource-detail-view"
          column={1}
          items={items.map((item) => ({ ...item, label: text(item.key) }))}
          size="small"
        />
      </RecordArea>
    </Card>
  );
};

export const DriverOverviewTab = ({ hours, onAction, readiness, trips }: DriverOverviewTabProps) => {
  const { t } = useTranslation();
  const { canViewAttendance } = useDriverAccess();
  const { number } = useTruckFormat();
  const truck = trips.assigned?.vehicle.truck;

  return (
    <Row gutter={[16, 16]}>
      <Col lg={16} xs={24}>
        <Flex gap={16} vertical>
          <DriverConditionsCard hours={hours} onAction={onAction} readiness={readiness} trips={trips} />
          <Card
            className="table-card"
            extra={
              trips.month.count > 0 ? (
                <Typography.Text type="secondary">
                  {t("trucks.activity.monthValue", { count: trips.month.count, km: number(trips.month.km) })}
                </Typography.Text>
              ) : null
            }
            title={t("driverProfile.trips.recent")}
          >
            <DriverTripsArea trips={trips}>
              <DriverTripsTable
                empty={t("driverProfile.trips.none")}
                trips={recentTrips(trips.trips).slice(0, RECENT)}
              />
            </DriverTripsArea>
          </Card>
        </Flex>
      </Col>
      <Col lg={8} xs={24}>
        <Flex gap={16} vertical>
          <Card className="table-card" title={t("driverProfile.placeTitle")}>
            {truck ? <TruckMap height={200} trip={trips.current} truck={truck} /> : (
              <Typography.Paragraph className="table-card__note" type="secondary">{t("drivers.noVehicle")}</Typography.Paragraph>
            )}
          </Card>
          {canViewAttendance ? <HoursCard hours={hours} readiness={readiness} /> : null}
        </Flex>
      </Col>
    </Row>
  );
};
