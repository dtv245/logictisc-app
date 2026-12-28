/** Đầu trang chi tiết chuyến: đường dẫn, số chuyến, trạng thái, tóm tắt tuyến và nút sửa. */
import { EditOutlined, ReloadOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { PageHeader } from "@/components/ui/PageHeader";
import { StatusTag } from "@/components/ui/StatusTag";
import { routes } from "@/constants/routes";
import type { Trip } from "@/types/trips/trip.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { statusTone } from "@/utils/status/statusTone";
import { formatTripDistanceKm, getTripStatusLabel, plannedTripMiles } from "@/utils/trips/tripDisplay";

export interface TripDetailHeaderProps {
  canEdit: boolean;
  isRefreshing?: boolean;
  loadCount: number;
  onNavigate: (path: string) => void;
  onRefresh: () => void;
  stops: readonly TripStopExecution[];
  trip: Trip;
}

export const TripDetailHeader = ({
  canEdit,
  isRefreshing = false,
  loadCount,
  onNavigate,
  onRefresh,
  stops,
  trip,
}: TripDetailHeaderProps) => {
  const { i18n, t } = useTranslation();
  const list = routes.resources.trips.list;
  const from = stops.at(0)?.addressCity?.trim();
  const to = stops.at(-1)?.addressCity?.trim();
  const summary = [
    from && to && stops.length > 1 ? t("tripDetail.summary.route", { from, to }) : trip.name?.trim(),
    loadCount > 0 ? t("tripDetail.summary.loads", { count: loadCount }) : undefined,
    formatTripDistanceKm(plannedTripMiles(trip), toIntlLocale(i18n.language)),
  ].filter((part) => part && part !== "—").join(", ");

  return (
    <PageHeader
      breadcrumb={[
        t("navigation.zones.operations"),
        <Link key="trips" to={list}>
          {t("navigation.items.trips")}
        </Link>,
        String(trip.number),
      ]}
      extra={
        <>
          <Button icon={<ReloadOutlined spin={isRefreshing} />} onClick={onRefresh}>
            {t("trips.detail.refresh", { defaultValue: "Làm mới" })}
          </Button>
          {canEdit ? (
            <Button
              icon={<EditOutlined />}
              onClick={() =>
                onNavigate(routes.resources.trips.edit.replace(":id", encodeURIComponent(String(trip.id))))
              }
            >
              {t("actions.edit")}
            </Button>
          ) : null}
        </>
      }
      onBack={() => onNavigate(list)}
      showTitle
      summary={summary}
      tag={<StatusTag label={getTripStatusLabel(trip.status, t)} tone={statusTone(trip.status, "trips")} />}
      title={t("tripList.quickView.title", { number: trip.number })}
    />
  );
};
