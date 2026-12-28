/** Các ô của danh sách chuyến xe. Số km hiện theo dữ liệu backend đã ghi, chưa có thì để trống. */
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { routes } from "@/constants/routes";
import type { Trip } from "@/types/trips/trip.types";
import { formatDateOnly, formatTimeOnly } from "@/utils/formatters/dateTime";
import { displayValue } from "@/utils/formatters/display";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { isStatus } from "@/utils/status/statusMatch";
import { formatTripKm, plannedTripMiles } from "@/utils/trips/tripDisplay";

const tripPath = (trip: Trip) =>
  routes.resources.trips.show.replace(":id", encodeURIComponent(String(trip.id)));

export const TripNumberCell = ({ trip }: { trip: Trip }) => (
  <TwoLineCell
    main={
      <Link className="table-number-link" to={tripPath(trip)}>
        {displayValue(trip.number)}
      </Link>
    }
    sub={trip.name?.trim()}
  />
);

const EmptyValue = () => <span className="table-cell-empty">—</span>;

export const DispatchedCell = ({ trip }: { trip: Trip }) => {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  if (trip.dispatchedAt) {
    return (
      <TwoLineCell
        main={formatTimeOnly(trip.dispatchedAt, { locale })}
        sub={formatDateOnly(trip.dispatchedAt, { locale })}
      />
    );
  }
  // Chuyến đã chạy mà thiếu giờ phát lệnh là backend chưa ghi, không phải "chưa phát lệnh".
  return isStatus(trip.status, "planned") ? (
    <span className="table-cell-empty">{t("tripList.notDispatched")}</span>
  ) : (
    <EmptyValue />
  );
};

export const DistanceCell = ({ trip }: { trip: Trip }) => {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const planned = plannedTripMiles(trip);
  if (trip.actualDistanceMiles == null) return <>{formatTripKm(planned, locale)}</>;
  return (
    <TwoLineCell
      main={formatTripKm(trip.actualDistanceMiles, locale)}
      sub={t("tripList.distanceOf", { planned: formatTripKm(planned, locale) })}
    />
  );
};

export const EmptyDistanceCell = ({ trip }: { trip: Trip }) => {
  const { i18n } = useTranslation();
  return <>{formatTripKm(trip.emptyMiles, toIntlLocale(i18n.language))}</>;
};

export const OpenTripLink = ({ trip }: { trip: Trip }) => {
  const { t } = useTranslation();
  return (
    <Link aria-label={`${t("tripList.open")} ${displayValue(trip.number)}`} to={tripPath(trip)}>
      {t("tripList.open")}
    </Link>
  );
};
