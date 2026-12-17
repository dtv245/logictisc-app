/** Một dòng chuyến trong danh sách bên trái của bảng điều phối chuyến. */

import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/StatusTag";
import { statusTone } from "@/components/statusTone";
import type { Trip } from "@/types/trips/trip.types";
import { formatDistance } from "@/utils/distance";

export interface TripQueueCardProps {
  trip: Trip;
  selected: boolean;
  onSelect: (tripId: string) => void;
}

export const TripQueueCard = ({ trip, selected, onSelect }: TripQueueCardProps) => {
  const { t } = useTranslation();
  const numberLabel =
    trip.number !== undefined && trip.number !== null ? `#${trip.number}` : "—";
  const truckLabel =
    trip.truckNumber?.trim() ||
    t("trips.detail.unassignedTruck", { defaultValue: "Chưa gán xe" });
  const distance = Number.isFinite(Number(trip.totalDistance))
    ? formatDistance(Number(trip.totalDistance), "mi", { locale: "vi-VN" })
    : null;

  return (
    <button
      aria-pressed={selected}
      className={`tms-decision-row${selected ? " is-selected" : ""}`}
      data-testid={`trip-queue-item-${trip.id}`}
      onClick={() => onSelect(String(trip.id))}
      type="button"
    >
      <span className="tms-decision-row__main">
        <strong className="table-cell-ellipsis">
          {numberLabel} ·{" "}
          {trip.name?.trim() ||
            t("resources.trips", { defaultValue: "Chuyến xe" })}
        </strong>
        <small className="tms-muted table-cell-ellipsis">
          {truckLabel}
          {distance ? ` · ${distance}` : ""}
        </small>
      </span>
      <span className="tms-decision-row__meta">
        <StatusTag label={trip.status} tone={statusTone(trip.status)} />
      </span>
    </button>
  );
};
