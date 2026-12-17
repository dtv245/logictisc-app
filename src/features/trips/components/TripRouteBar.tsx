/**
 * Thanh thông tin đường đi dưới bản đồ (bottom panel của MapShell).
 *
 * Cùng vai trò với thanh "lô đang chọn" ở màn điều phối đơn hàng: cho biết
 * điểm đi → điểm đến, số điểm dừng, quãng đường/thời gian và mở chi tiết.
 * Không có tọa độ thì nói rõ chưa vẽ được đường đi, không bịa khoảng cách.
 */

import { Alert, Button, Spin, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/StatusTag";
import { statusTone } from "@/components/statusTone";
import type { Trip } from "@/types/trips/trip.types";
import { formatDistance } from "@/utils/distance";

import type { TripRouteSource } from "@/features/trips/utils/tripRoute";

/** Tóm tắt tuyến từ OSRM (cùng nguồn với màn chi tiết đơn hàng). */
export interface TripRouteSummary {
  distanceMiles: number | null;
  durationMinutes: number | null;
  isLoading: boolean;
  isError: boolean;
  /** true khi chưa có geometry và bản đồ chỉ nối thẳng A–B để tham khảo. */
  isReferenceLine: boolean;
}

export interface TripRouteBarProps {
  trip: Trip | null;
  source: TripRouteSource | null;
  stopsLoading: boolean;
  stopsError: boolean;
  route: TripRouteSummary;
  onOpen: () => void;
}

export const TripRouteBar = ({
  trip,
  source,
  stopsLoading,
  stopsError,
  route,
  onOpen,
}: TripRouteBarProps) => {
  const { t } = useTranslation();

  if (!trip) {
    return (
      <p className="tms-empty" data-testid="trip-route-bar">
        {t("trips.board.noSelection", {
          defaultValue: "Chọn một chuyến trong danh sách để xem đường đi.",
        })}
      </p>
    );
  }

  const numberLabel =
    trip.number !== undefined && trip.number !== null ? `#${trip.number}` : "";
  const tripDistance = Number.isFinite(Number(trip.totalDistance))
    ? formatDistance(Number(trip.totalDistance), "mi", { locale: "vi-VN" })
    : null;
  const routeDistance =
    route.distanceMiles !== null
      ? formatDistance(route.distanceMiles, "mi", { locale: "vi-VN" })
      : tripDistance;
  const duration =
    route.durationMinutes !== null
      ? t("trips.board.minutes", {
          defaultValue: "{{count}} phút",
          count: route.durationMinutes,
        })
      : "—";

  return (
    <div className="tms-stack" data-testid="trip-route-bar">
      <div className="tms-row" style={{ justifyContent: "space-between" }}>
        <strong>
          {numberLabel}{" "}
          {trip.name?.trim() ||
            t("resources.trips", { defaultValue: "Chuyến xe" })}
        </strong>
        <div className="tms-row">
          <StatusTag label={trip.status} tone={statusTone(trip.status)} />
          <Button onClick={onOpen} size="small" type="primary">
            {t("trips.board.viewDetail", { defaultValue: "Xem chi tiết" })}
          </Button>
        </div>
      </div>

      {stopsLoading ? (
        <Spin size="small" />
      ) : stopsError ? (
        <Alert
          message={t("trips.board.stopsError", {
            defaultValue: "Không tải được điểm dừng của chuyến.",
          })}
          showIcon
          type="warning"
        />
      ) : !source ? (
        <Alert
          message={t("trips.board.noCoordinates", {
            defaultValue:
              "Chuyến này chưa có đủ tọa độ điểm dừng nên chưa vẽ được đường đi.",
          })}
          showIcon
          type="info"
        />
      ) : source.samePoint ? (
        <Alert
          message={t("trips.board.samePoint", {
            defaultValue:
              "Điểm đi và điểm đến trùng nhau nên chuyến này không có đường đi để vẽ.",
          })}
          showIcon
          type="info"
        />
      ) : (
        <>
          <dl className="tms-detail-list">
            <div>
              <dt>{t("trips.board.origin", { defaultValue: "Điểm đi" })}</dt>
              <dd>{source.origin.label}</dd>
            </div>
            <div>
              <dt>
                {t("trips.board.destination", { defaultValue: "Điểm đến" })}
              </dt>
              <dd>{source.destination.label}</dd>
            </div>
            <div>
              <dt>
                {t("trips.board.stopCount", { defaultValue: "Số điểm dừng" })}
              </dt>
              <dd>{source.stopCount}</dd>
            </div>
            <div>
              <dt>{t("trips.board.distance", { defaultValue: "Quãng đường" })}</dt>
              <dd>{routeDistance ?? "—"}</dd>
            </div>
            <div>
              <dt>
                {t("trips.board.duration", {
                  defaultValue: "Thời gian dự kiến",
                })}
              </dt>
              <dd>{duration}</dd>
            </div>
          </dl>

          {route.isLoading ? (
            <Typography.Text type="secondary">
              {t("trips.board.routeLoading", {
                defaultValue: "Đang tính tuyến đường…",
              })}
            </Typography.Text>
          ) : null}
          {route.isReferenceLine ? (
            <Typography.Text type="secondary">
              {t("trips.board.routeFallback", {
                defaultValue:
                  "Chưa có tuyến lái xe; đường nối A–B trên bản đồ chỉ là tham khảo.",
              })}
            </Typography.Text>
          ) : null}
          {route.isError ? (
            <Typography.Text type="danger">
              {t("trips.board.routeError", {
                defaultValue: "Không tính được tuyến đường lái xe.",
              })}
            </Typography.Text>
          ) : null}
        </>
      )}
    </div>
  );
};
