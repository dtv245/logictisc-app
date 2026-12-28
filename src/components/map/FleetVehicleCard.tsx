/** Thẻ của xe đang chọn trên bản đồ: chuyến, giờ đến, hàng trên xe, từng điểm dừng và việc làm tiếp. */
import { CloseOutlined, PhoneOutlined } from "@ant-design/icons";
import { Button, Descriptions, Flex, Progress, theme, Timeline, Typography } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { LinkButton } from "@/components/ui/LinkButton";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { loadShowPath, recordPath, routes } from "@/constants/routes";
import { useFleetFormat } from "@/hooks/tms-flow/useFleetFormat";
import { useFleetVehicleDetail } from "@/hooks/tms-flow/useFleetVehicleDetail";
import type { FleetRoute, FleetVehicle } from "@/types/tms-flow/fleet.types";
import { displayValue } from "@/utils/formatters/display";
import { telHref } from "@/utils/formatters/phone";
import { isStatus } from "@/utils/status/statusMatch";
import { isDarkTheme } from "@/utils/status/statusPalette";
import { fleetColor } from "@/utils/tms-flow/fleetPalette";

import "./FleetVehicleCard.scss";

interface FleetVehicleCardProps {
  /** Bỏ phần từng điểm dừng, cho chỗ chỉ cần xem nhanh. */
  isCompact?: boolean;
  onClose: () => void;
  route?: FleetRoute;
  vehicle: FleetVehicle;
}

export const FleetVehicleCard = ({ isCompact = false, onClose, route, vehicle }: FleetVehicleCardProps) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const { clock, number, stopName, stopTime, stopTimes, tag, tons } = useFleetFormat();
  const detail = useFleetVehicleDetail(vehicle);
  const { etas, group, plate, position, situation, state, stops, trip, truck } = vehicle;
  const { lateMinutes, nextEta, nextStop } = situation;
  const text = (key: string, values?: Record<string, unknown>) => t(`fleetMap.card.${key}`, values);
  const isDark = isDarkTheme(token);
  const color = fleetColor(state, isDark);

  const truckType = t(`fleetMap.truckTypes.${truck.type.toUpperCase()}`, { defaultValue: "" });
  const subtitle = [
    detail.driverName || t("fleetMap.list.noDriver"),
    [tons(vehicle), truckType].filter(Boolean).join(" "),
  ].filter(Boolean).join(", ");

  const eta = () => {
    if (!nextStop || !nextEta?.eta) return text("etaUnknown");
    const appointment = stopTime(nextStop);
    const value = appointment
      ? text("etaValue", { appointment, eta: clock(nextEta.eta) })
      : clock(nextEta.eta);
    return lateMinutes === null ? value : <Typography.Text type="danger">{value}</Typography.Text>;
  };

  const rows: Array<[key: string, value: ReactNode]> = [];
  if (trip) {
    const path = recordPath(routes.resources.trips.show, String(trip.id));
    rows.push(["trip", <Link key="trip" to={path}>{displayValue(trip.number)}</Link>]);
  }
  if (detail.loads.length > 0) {
    rows.push([
      "loads",
      <Flex gap="0 8px" key="loads" wrap>
        {detail.loads.map((load) => (
          <Link key={String(load.id)} to={loadShowPath(String(load.id))}>{displayValue(load.number)}</Link>
        ))}
      </Flex>,
    ]);
  }
  if (nextStop) rows.push(["nextStop", stopName(nextStop)], ["eta", eta()]);
  if (route?.remainingKm != null && route.totalKm) {
    rows.push(["remaining", text("remainingValue", { left: number(route.remainingKm), total: number(route.totalKm) })]);
  }
  if (!position) rows.push(["position", t("fleetMap.list.noPosition")]);

  const capacity = truck.vehicleCapacity;
  const nextIndex = nextStop ? stops.indexOf(nextStop) : -1;
  // Xe đang ở giữa hai điểm khi điểm trước đã rời và điểm tới chưa đến.
  const isBetweenStops = nextIndex > 0 && !nextStop?.arrivedAt;
  const timeline = stops.flatMap((stop, index) => {
    const isDone = isStatus(stop.status, "departed");
    const stopItem = {
      children: <TwoLineCell main={stopName(stop)} sub={stopTimes(stop, etas.find((item) => item.stopId === stop.id))} />,
      color: isDone ? fleetColor("available", isDark) : index === nextIndex && stop.arrivedAt ? color : "gray",
      key: stop.id,
    };
    if (!isBetweenStops || index !== nextIndex) return [stopItem];
    const left = route?.remainingKm;
    const here = (
      <TwoLineCell
        main={text("onTheWay")}
        sub={left == null ? undefined : text("kmLeft", { km: number(left) })}
      />
    );
    return [{ children: here, color, key: "here" }, stopItem];
  });

  const action = {
    free: <LinkButton to={routes.tmsFlow.dispatch} type="primary">{text("assign")}</LinkButton>,
    running: trip ? (
      <LinkButton to={recordPath(routes.resources.trips.show, String(trip.id))} type="primary">{text("openTrip")}</LinkButton>
    ) : null,
    stopped: null,
  }[group] ?? (
    <LinkButton to={recordPath(routes.resources.trucks.show, truck.id)} type="primary">{text("openTruck")}</LinkButton>
  );

  return (
    <section aria-label={plate} className="fleet-card" data-testid="live-tracking-details">
      <Flex align="flex-start" gap={8} justify="space-between">
        <Typography.Title level={3}>{plate}</Typography.Title>
        <Flex align="center" gap={4}>
          <StatusTag {...tag(vehicle)} />
          <Button aria-label={text("close")} icon={<CloseOutlined />} onClick={onClose} size="small" title={text("close")} type="text" />
        </Flex>
      </Flex>
      <Typography.Text type="secondary">{subtitle}</Typography.Text>
      {rows.length > 0 ? (
        <Descriptions
          column={1}
          items={rows.map(([key, children]) => ({ children, key, label: text(key) }))}
          size="small"
        />
      ) : null}
      {trip && capacity && detail.onBoardKg !== null ? (
        <div>
          <Flex gap={8} justify="space-between">
            <Typography.Text type="secondary">{text("cargo")}</Typography.Text>
            <span>{text("cargoValue", { capacity: number(capacity), weight: number(detail.onBoardKg) })}</span>
          </Flex>
          <Progress
            aria-label={text("cargo")}
            percent={Math.round((detail.onBoardKg / capacity) * 100)}
            showInfo={false}
            size="small"
            status={detail.onBoardKg > capacity ? "exception" : "normal"}
          />
        </div>
      ) : null}
      {timeline.length > 0 && !isCompact ? <Timeline items={timeline} /> : null}
      {route?.isReference ? <Typography.Text type="secondary">{text("reference")}</Typography.Text> : null}
      <Flex gap={8} wrap>
        {detail.phone ? <Button href={telHref(detail.phone)} icon={<PhoneOutlined />}>{text("call")}</Button> : null}
        {action}
      </Flex>
    </section>
  );
};
