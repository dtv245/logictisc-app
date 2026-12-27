/** Tên của từng chuyến trong quyết toán, dùng cho bảng, khung cảnh báo và bảng in. */
import { useTranslation } from "react-i18next";

import { loadShowPath, recordPath, routes } from "@/constants/routes";
import type { SettlementTrip } from "@/hooks/settlements/useSettlementTrips";

export interface SettlementTripName {
  name: string;
  /** Trang của chuyến hoặc của đơn; không có khi vai này không xem được cả hai. */
  path?: string;
  route?: string;
}

export const useSettlementTripNames = () => {
  const { t } = useTranslation();
  /** `index` là thứ tự trong kỳ, dùng khi chưa đọc được chuyến. */
  return ({ load, loadIds, trip }: SettlementTrip, index: number): SettlementTripName => {
    if (trip) {
      return {
        name: t("driverSettlements.trips.number", { number: trip.number }),
        path: recordPath(routes.resources.trips.show, trip.id),
        route: trip.name,
      };
    }
    if (load) {
      return {
        name: t("driverSettlements.trips.load", { number: load.number }),
        path: loadShowPath(load.id),
        route: loadIds.length > 1 ? t("driverSettlements.trips.loads", { count: loadIds.length }) : load.name,
      };
    }
    return { name: t("driverSettlements.trips.unnamed", { index: index + 1 }) };
  };
};
