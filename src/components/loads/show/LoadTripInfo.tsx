/** Thông tin chuyến xe chứa Load (đã xác minh) và xe của chuyến — xe lấy từ Trip, không từ Load. */
import { CarOutlined, ExportOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { Alert, Button, Card, Descriptions, Space } from "antd";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { StatusTag } from "@/components/ui/StatusTag";
import { routes } from "@/constants/routes";
import type { Trip } from "@/types/trips/trip.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { formatDistance } from "@/utils/distance";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { statusTone } from "@/utils/statusTone";
import { lbsToKg } from "@/utils/loads/loadUnits";
import { formatNumberVN, getVehicleTypeLabel } from "@/utils/vehicle";

export interface LoadTripInfoProps {
  trip: Trip;
  truck: TruckResponse | undefined;
  truckError: boolean;
  dispatcherName?: string | null;
}

const km = (miles?: number | null) =>
  miles != null ? formatDistance(miles, "mi", { displayUnit: "km", locale: "vi-VN", maximumFractionDigits: 1 }) : "—";
/** Tải trọng xe backend lưu theo lbs; hiển thị kg theo quyết định đơn vị km/kg/m³. */
const capacityKg = (lbs?: number | null) => (lbs != null ? `${formatNumberVN(Math.round(lbsToKg(lbs)))} kg` : "—");
const time = (value?: string | null) => (value ? formatDateTime(value) : "—");

export function LoadTripInfo({ trip, truck, truckError, dispatcherName }: LoadTripInfoProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const canOpenTrip = useCan({ resource: "trips", action: "show", params: { id: trip.id } }).data?.can === true;
  const canOpenTruck = useCan({ resource: "trucks", action: "show", params: { id: trip.truckId ?? "" } }).data?.can === true;

  return (
    <Card
      title={<Space><CarOutlined />{t("loadShow.dispatch.trip")} #{trip.number}</Space>}
      extra={canOpenTrip ? (
        <Button icon={<ExportOutlined />} onClick={() => navigate(routes.resources.trips.show.replace(":id", encodeURIComponent(trip.id)))}>
          {t("loadShow.dispatch.openTrip")}
        </Button>
      ) : null}
      data-testid="load-trip-info"
    >
      {truckError && <Alert type="warning" showIcon message={t("loadShow.dispatch.truckError")} style={{ marginBottom: 12 }} />}
      <Descriptions
        size="small"
        bordered
        column={{ xs: 1, md: 2, xl: 3 }}
        items={[
          { key: "number", label: t("loadShow.dispatch.tripNumber"), children: `#${trip.number}` },
          { key: "name", label: t("loadShow.dispatch.tripName"), children: trip.name || "—" },
          { key: "status", label: t("loadShow.dispatch.tripStatus"), children: <StatusTag label={t(`loadShow.tripStatus.${trip.status.toUpperCase()}`, { defaultValue: trip.status })} tone={statusTone(trip.status)} /> },
          { key: "truck", label: t("loadShow.dispatch.truck"), children: (
            <Space>
              {truck?.licensePlate || trip.truckNumber || truck?.number || "—"}
              {canOpenTruck && trip.truckId && (
                <Button type="link" size="small" onClick={() => navigate(routes.resources.trucks.show.replace(":id", encodeURIComponent(trip.truckId as string)))}>
                  {t("loadShow.dispatch.openTruck")}
                </Button>
              )}
            </Space>
          ) },
          { key: "truckType", label: t("loadShow.dispatch.truckType"), children: truck?.type ? getVehicleTypeLabel(truck.type) : "—" },
          { key: "capacity", label: t("loadShow.dispatch.capacity"), children: capacityKg(truck?.vehicleCapacity) },
          { key: "dispatcher", label: t("loadShow.dispatch.dispatcher"), children: dispatcherName || "—" },
          { key: "dispatchedAt", label: t("loadShow.dispatch.dispatchedAt"), children: time(trip.dispatchedAt) },
          { key: "completedAt", label: t("loadShow.dispatch.completedAt"), children: time(trip.completedAt) },
          { key: "planned", label: t("loadShow.dispatch.plannedDistance"), children: km(trip.plannedDistanceMiles) },
          { key: "actual", label: t("loadShow.dispatch.actualDistance"), children: km(trip.actualDistanceMiles) },
        ]}
      />
    </Card>
  );
}
