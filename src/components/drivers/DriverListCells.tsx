/** Các ô của danh sách tài xế. */
import { Flex, theme } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { DriverAvatar } from "@/components/drivers/DriverAvatar";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { recordPath, routes } from "@/constants/routes";
import { DRIVER_PAPER_DAYS } from "@/hooks/drivers/useDriverBoard";
import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import type { DriverVehicle } from "@/hooks/drivers/useDriverVehicles";
import type { DriverAvailability, DriverDirectoryItem, DriverExpiringItemView } from "@/types/drivers/driver-profile.types";
import type { DriverDay } from "@/utils/dashboard/today";
import { driverName } from "@/utils/drivers/driverDisplay";
import { statusColors } from "@/utils/status/statusPalette";
import { statusTone } from "@/utils/status/statusTone";

const Muted = ({ children }: { children: string }) => <span className="table-cell-empty">{children}</span>;

export const DriverCell = ({ driver }: { driver: DriverDirectoryItem }) => (
  <Flex align="center" gap={12}>
    <DriverAvatar driver={driver} />
    <TwoLineCell
      main={
        <Link className="table-number-link" to={recordPath(routes.resources.drivers.show, driver.id)}>
          {driverName(driver)}
        </Link>
      }
      sub={driver.phoneNumber?.trim() || driver.email}
    />
  </Flex>
);

export const DriverAvailabilityCell = ({ availability }: { availability?: DriverAvailability }) => {
  const { t } = useTranslation();
  return availability ? (
    <StatusTag label={t(`drivers.availability.${availability}`)} tone={statusTone(availability, "drivers")} />
  ) : (
    <Muted>{t("drivers.availability.none")}</Muted>
  );
};

export const DriverVehicleCell = ({ assigned }: { assigned?: DriverVehicle }) => {
  const { t } = useTranslation();
  if (!assigned) return <Muted>{t("drivers.noVehicle")}</Muted>;
  const { isCoDriver, vehicle } = assigned;
  const trip = vehicle.trip?.number;
  return (
    <TwoLineCell
      main={vehicle.plate}
      sub={
        <>
          {isCoDriver ? `${t("drivers.coDriverOf")}, ` : null}
          {trip ? t("trucks.place.trip", { number: trip }) : t("drivers.noTrip")}
        </>
      }
    />
  );
};

/** Backend chưa trả vị trí của tài xế trong danh sách, nên ghi vị trí của xe người đó đang giữ. */
export const DriverPlaceCell = ({ assigned }: { assigned?: DriverVehicle }) => {
  const { t } = useTranslation();
  const { place } = useDriverFormat();
  if (!assigned?.vehicle.position) return <Muted>{t("trucks.place.none")}</Muted>;
  return <>{place(assigned.vehicle.truck)}</>;
};

export const DriverTodayCell = ({ day }: { day?: DriverDay }) => {
  const { t } = useTranslation();
  const { duration, shift } = useDriverFormat();
  if (!day) return <Muted>{t("drivers.today.absent")}</Muted>;
  const worked = day.row.totalNetWorkMinutes;
  return (
    <TwoLineCell
      main={shift(day)}
      sub={worked > 0 ? t("drivers.today.worked", { duration: duration(worked) }) : undefined}
    />
  );
};

interface DriverPaperCellProps {
  /** Đã tải xong danh sách giấy sắp hết hạn; chưa thì không được nói là "không có". */
  isKnown: boolean;
  paper?: DriverExpiringItemView;
}

export const DriverPaperCell = ({ isKnown, paper }: DriverPaperCellProps) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const { date, paperName } = useDriverFormat();
  if (!paper) return <Muted>{isKnown ? t("drivers.paper.none", { days: DRIVER_PAPER_DAYS }) : "—"}</Muted>;
  return (
    <TwoLineCell
      main={
        paper.expiryStatus === "VALID" ? date(paper.expiryDate) : (
          <span style={{ color: statusColors("urgent", token).text }}>{date(paper.expiryDate)}</span>
        )
      }
      sub={paperName(paper.type)}
    />
  );
};
