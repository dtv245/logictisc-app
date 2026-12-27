/** Thẻ đầu hồ sơ: ảnh đại diện, sáu thông tin hay cần nhất và hàng tab. */
import { useOne, type BaseRecord } from "@refinedev/core";
import { Card, Col, Descriptions, Row, Tabs, type TabsProps } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { DriverAvatar } from "@/components/drivers/DriverAvatar";
import { recordPath, routes } from "@/constants/routes";
import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import type { DriverReadiness } from "@/hooks/drivers/useDriverReadiness";
import type { DriverTrips } from "@/hooks/drivers/useDriverTrips";
import type { DriverDirectoryItem } from "@/types/drivers/driver-profile.types";
import { displayValue } from "@/utils/formatters/display";
import { telHref } from "@/utils/formatters/phone";

interface DriverSummaryCardProps {
  activeTab: string;
  driver: DriverDirectoryItem;
  onTabChange: (tab: string) => void;
  readiness: DriverReadiness;
  tabs: TabsProps["items"];
  trips: DriverTrips;
}

export const DriverSummaryCard = ({ activeTab, driver, onTabChange, readiness, tabs, trips }: DriverSummaryCardProps) => {
  const { t } = useTranslation();
  const { date, phonePlace, place } = useDriverFormat();
  const { assigned, current, next } = trips;
  const license = readiness.data?.license;
  const phone = driver.phoneNumber?.trim();
  const trip = current ?? next;
  const truck = assigned?.vehicle.truck;
  // Chưa xe nào ghi tên người này thì lấy xe thường lái trong tình trạng của tài xế.
  const usualTruckId = truck ? undefined : readiness.data?.status?.defaultVehicleId ?? undefined;
  const usual = useOne<BaseRecord>({
    errorNotification: false,
    id: usualTruckId,
    queryOptions: { enabled: Boolean(usualTruckId), retry: false },
    resource: "trucks",
  });
  const vehicle = truck
    ? { id: truck.id, plate: assigned?.vehicle.plate }
    : usualTruckId && usual.data ? { id: usualTruckId, plate: String(usual.data.data.licensePlate ?? usual.data.data.number ?? "") } : null;

  const items = [
    { key: "phone", children: phone ? <a href={telHref(phone)}>{phone}</a> : "—" },
    {
      key: "vehicle",
      children: vehicle ? (
        <Link to={recordPath(routes.resources.trucks.show, vehicle.id)}>{vehicle.plate}</Link>
      ) : t("drivers.noVehicle"),
    },
    {
      key: "license",
      children: license
        ? t("driverProfile.summary.license", { date: date(license.expiryDate), value: license.licenseClass })
        : t(readiness.isLoading ? "asyncState.loading" : "drivers.paper.missing"),
    },
    { key: "joined", children: driver.joinedDate ? date(driver.joinedDate) : "—" },
    {
      key: current ? "trip" : "nextTrip",
      children: trip ? (
        <Link to={recordPath(routes.resources.trips.show, String(trip.id))}>{displayValue(trip.number)}</Link>
      ) : t("drivers.noTrip"),
    },
    { key: "place", children: phonePlace(readiness.data?.status) ?? (truck ? place(truck) : t("trucks.place.none")) },
  ];

  return (
    <Card className="tabbed-card">
      <Row align="middle" gutter={[24, 16]} wrap={false}>
        <Col flex="none">
          <DriverAvatar driver={driver} size={64} />
        </Col>
        <Col flex="auto">
          <Descriptions
            className="resource-detail-view"
            column={{ lg: 3, sm: 2, xs: 1 }}
            items={items.map((item) => ({ ...item, label: t(`driverProfile.summary.${item.key === "license" ? "licenseLabel" : item.key}`) }))}
            size="small"
          />
        </Col>
      </Row>
      <Tabs activeKey={activeTab} items={tabs} onChange={onTabChange} />
    </Card>
  );
};
