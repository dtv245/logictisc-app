/** Ngăn xem nhanh một tài xế: giấy tờ cần chú ý, vị trí xe, liên hệ, hôm nay và điều kiện nhận chuyến. */
import { Descriptions, Flex, Typography, type DescriptionsProps } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { DriverPaperAlerts, DriverPaperRows, DriverTripButton } from "@/components/drivers/DriverReadiness";
import { TruckMap } from "@/components/map/TruckMap";
import { AsyncStateView } from "@/components/ui/AsyncState";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { StatusTag } from "@/components/ui/StatusTag";
import { recordPath, routes } from "@/constants/routes";
import type { useDriverBoard } from "@/hooks/drivers/useDriverBoard";
import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import { useDriverReadiness, type DriverReadiness } from "@/hooks/drivers/useDriverReadiness";
import { useQuickViewRecord } from "@/hooks/crud/useQuickViewRecord";
import type { DriverDirectoryItem } from "@/types/drivers/driver-profile.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { resolveAsyncState } from "@/utils/http/asyncStateModel";
import { driverName } from "@/utils/drivers/driverDisplay";
import { displayValue } from "@/utils/formatters/display";
import { telHref } from "@/utils/formatters/phone";
import { statusTone } from "@/utils/status/statusTone";

type Board = ReturnType<typeof useDriverBoard>;

interface ContentProps {
  board: Board;
  driver: DriverDirectoryItem;
  readiness: DriverReadiness;
}

const Section = ({ rows, title }: Pick<DescriptionsProps, "title"> & { rows: [key: string, value: ReactNode][] }) => {
  const { t } = useTranslation();
  return (
    <Descriptions
      className="resource-detail-view"
      column={1}
      items={rows.map(([key, children]) => ({ children, key, label: t(`drivers.quick.${key}`) }))}
      size="small"
      title={title}
    />
  );
};

const Content = ({ board, driver, readiness }: ContentProps) => {
  const { t } = useTranslation();
  const { date, duration, phonePlace, place, shift } = useDriverFormat();
  const day = board.dayOf(driver.id);
  const assigned = board.vehicleOf(driver.id);
  const truck = assigned?.vehicle.truck;
  const trip = assigned?.vehicle.trip;
  const phone = driver.phoneNumber?.trim();
  const worked = day?.row.totalNetWorkMinutes ?? 0;

  return (
    <Flex gap={24} vertical>
      <DriverPaperAlerts readiness={readiness} />
      {truck && assigned.vehicle.position ? (
        <div className="quick-view-drawer__bleed">
          <TruckMap height={200} trip={trip} truck={truck} />
        </div>
      ) : null}
      <Section
        rows={[
          ["phone", phone ? <a href={telHref(phone)}>{phone}</a> : "—"],
          ["email", displayValue(driver.email)],
          ["joined", driver.joinedDate ? date(driver.joinedDate) : "—"],
          ["employment", t(`drivers.status.${driver.status.toUpperCase()}`, { defaultValue: driver.status })],
        ]}
        title={t("drivers.quick.contact")}
      />
      <Section
        rows={[
          [
            "shift",
            <>
              {day ? shift(day) : t("drivers.today.absent")}
              {worked > 0 ? `, ${t("drivers.today.worked", { duration: duration(worked) }).toLocaleLowerCase()}` : null}
            </>,
          ],
          ["place", phonePlace(readiness.data?.status) ?? (truck ? place(truck) : t("trucks.place.none"))],
          [
            "vehicle",
            truck ? (
              <Link to={recordPath(routes.resources.trucks.show, truck.id)}>{assigned.vehicle.plate}</Link>
            ) : t("drivers.noVehicle"),
          ],
          [
            "trip",
            trip ? (
              <Link to={recordPath(routes.resources.trips.show, String(trip.id))}>{displayValue(trip.number)}</Link>
            ) : t("drivers.noTrip"),
          ],
        ]}
        title={t("drivers.quick.today")}
      />
      <section>
        <Typography.Title level={5}>{t("drivers.quick.ready")}</Typography.Title>
        <DriverPaperRows readiness={readiness} />
      </section>
    </Flex>
  );
};

interface DriverQuickViewProps {
  board: Board;
  /** Tài xế đang xem; bỏ trống là ngăn đóng. */
  id?: string;
  onClose: () => void;
}

export const DriverQuickView = ({ board, id, onClose }: DriverQuickViewProps) => {
  const { t } = useTranslation();
  const { isForbidden, query, record: driver, shownId } = useQuickViewRecord<DriverDirectoryItem>("drivers", id);
  const readiness = useDriverReadiness(shownId);
  const availability = readiness.data?.status?.availability ?? board.availabilityOf(shownId ?? "");

  return (
    <QuickViewDrawer
      footer={
        driver && shownId ? (
          <>
            <LinkButton to={recordPath(routes.resources.drivers.show, shownId)}>{t("drivers.open")}</LinkButton>
            <DriverTripButton assigned={board.vehicleOf(shownId)} readiness={readiness} />
          </>
        ) : null
      }
      onClose={onClose}
      open={Boolean(id)}
      tag={
        driver && availability ? (
          <StatusTag label={t(`drivers.availability.${availability}`)} tone={statusTone(availability, "drivers")} />
        ) : null
      }
      title={driver ? driverName(driver) : t("drivers.columns.driver")}
    >
      {isForbidden ? (
        <ForbiddenState />
      ) : (
        <AsyncStateView
          errorDescription={query.error ? apiErrorText(query.error, t, t("crud.loadError")) : undefined}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
          state={resolveAsyncState<DriverDirectoryItem>({
            data: driver,
            error: query.error,
            isEmpty: () => false,
            isLoading: query.isLoading,
          })}
        >
          {(loaded) => <Content board={board} driver={loaded} readiness={readiness} />}
        </AsyncStateView>
      )}
    </QuickViewDrawer>
  );
};
