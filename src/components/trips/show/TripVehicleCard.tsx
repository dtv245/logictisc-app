/** Xe và tài xế đang chạy chuyến; phân công tài xế mở trong ngăn riêng. */
import { PhoneOutlined, TeamOutlined } from "@ant-design/icons";
import { Avatar, Button, Card, Descriptions, Drawer, Flex, Skeleton, Typography } from "antd";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { TripDriverAssignments } from "@/components/trips/show/TripDriverAssignments";
import { routes } from "@/constants/routes";
import type { TripDetailState } from "@/hooks/trips/useTripDetail";
import type { Trip } from "@/types/trips/trip.types";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { telHref } from "@/utils/formatters/phone";
import { truckCapacity, truckPlate, truckTypeLabel } from "@/utils/trucks/truckDisplay";

interface TripVehicleCardProps {
  canManageDrivers: boolean;
  detail: Pick<TripDetailState, "drivers" | "truck">;
  trip: Trip;
}

const detailPath = (template: string, id: string) => template.replace(":id", encodeURIComponent(id));

export const TripVehicleCard = ({ canManageDrivers, detail, trip }: TripVehicleCardProps) => {
  const { i18n, t } = useTranslation();
  const [isManaging, setIsManaging] = useState(false);
  const { drivers, truck } = detail;
  const text = (key: string) => t(`tripDetail.vehicle.${key}`);

  const mainDriver = () => {
    if (drivers.isLoading) return <Skeleton active avatar paragraph={{ rows: 1 }} title={false} />;
    if (drivers.isError) return <Typography.Text>{text("driversError")}</Typography.Text>;
    if (!drivers.main) return <Typography.Text type="secondary">{text("noDriver")}</Typography.Text>;
    const { driverId, driverName } = drivers.main;
    return (
      <Flex align="center" gap={12}>
        <Avatar className="avatar-primary" size={40}>{driverName.trim().split(/\s+/).at(-1)?.charAt(0)}</Avatar>
        <div>
          {drivers.canOpen ? (
            <Link to={detailPath(routes.resources.drivers.show, driverId)}>{driverName}</Link>
          ) : (
            driverName
          )}
          {drivers.phone ? (
            <div>
              <Typography.Text type="secondary">{drivers.phone}</Typography.Text>
            </div>
          ) : null}
        </div>
      </Flex>
    );
  };

  const rows: Array<[string, ReactNode]> = [
    [
      "truck",
      trip.truckId && truck ? (
        <Link to={detailPath(routes.resources.trucks.show, trip.truckId)}>
          {truckPlate(truck)}
        </Link>
      ) : (
        trip.truckNumber?.trim() || text("noTruck")
      ),
    ],
    ...(truck
      ? ([
          ["type", truckTypeLabel(truck.type, t)],
          ["capacity", truckCapacity(truck.vehicleCapacity, toIntlLocale(i18n.language))],
        ] satisfies Array<[string, ReactNode]>)
      : []),
    ...(drivers.others.length > 0
      ? ([["coDrivers", drivers.others.map((driver) => driver.driverName).join(", ")]] satisfies Array<
          [string, ReactNode]
        >)
      : []),
  ];

  return (
    <Card title={text("title")}>
      <Flex gap={16} vertical>
        {mainDriver()}
        <Descriptions
          column={1}
          items={rows.map(([key, children]) => ({ key, label: text(key), children }))}
          size="small"
        />
        <Flex gap={8} wrap>
          {drivers.phone ? (
            <Button href={telHref(drivers.phone)} icon={<PhoneOutlined />}>
              {text("call")}
            </Button>
          ) : null}
          <Button icon={<TeamOutlined />} onClick={() => setIsManaging(true)}>
            {text(canManageDrivers ? "manage" : "history")}
          </Button>
        </Flex>
      </Flex>
      <Drawer
        destroyOnHidden
        onClose={() => setIsManaging(false)}
        open={isManaging}
        title={text(canManageDrivers ? "manage" : "history")}
        width="min(960px, 100vw)"
      >
        <TripDriverAssignments canManage={canManageDrivers} tripId={String(trip.id)} />
      </Drawer>
    </Card>
  );
};
