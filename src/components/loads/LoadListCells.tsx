/** Các ô của bảng đơn hàng. Cách ghi số liệu nằm ở `useLoadFormat`. */
import { Flex } from "antd";
import { useMemo, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { useResourceAction } from "@/components/crud/ResourceActionContext";
import { useTableData } from "@/components/crud/TableDataContext";
import { LoadStatusTags } from "@/components/loads/LoadStatusTags";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { loadShowPath } from "@/constants/routes";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useLoadNextStep } from "@/hooks/loads/useLoadNextStep";
import type { Load } from "@/types/loads/load.types";
import { placeName } from "@/utils/loads/loadListRow";

interface LoadCellProps {
  load: Load;
}

const MUTED = { color: "var(--color-text-secondary)" };
const MISSING = { color: "var(--color-error)" };

const useRowNextStep = (load: Load) => {
  const rows = useTableData();
  const pageLoadIds = useMemo(() => rows.map((row) => String(row.id)), [rows]);
  return useLoadNextStep(load, pageLoadIds);
};

export const LoadNumberCell = ({ load }: LoadCellProps) => {
  const actions = useResourceAction();

  // Bấm thường thì mở ngăn xem nhanh; Ctrl, Shift hay chuột giữa vẫn mở trang đầy đủ ở tab mới.
  const openQuickView = (event: MouseEvent) => {
    if (!actions || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    actions.showView(load.id);
  };

  return (
    <TwoLineCell
      main={
        <Link className="table-number-link" onClick={openQuickView} to={loadShowPath(load.id)}>
          {load.number}
        </Link>
      }
      sub={load.customerName}
    />
  );
};

export const LoadRouteCell = ({ load }: LoadCellProps) => {
  const { t } = useTranslation();
  const origin = placeName(load.originAddressCity, load.originAddressState) || t("loadList.noPlace");
  const destination = placeName(load.destinationAddressCity, load.destinationAddressState) || t("loadList.noPlace");
  return (
    <TwoLineCell
      main={
        <span className="route-point">
          <span aria-hidden className="route-point__dot route-point__dot--origin" />
          <span>{origin}</span>
        </span>
      }
      sub={
        <span className="route-point">
          <span aria-hidden className="route-point__dot route-point__dot--destination" />
          <span>{t("loadList.toDestination", { place: destination })}</span>
        </span>
      }
    />
  );
};

export const LoadScheduleCell = ({ load }: LoadCellProps) => {
  const { t } = useTranslation();
  const { dayTime, deliveryTime } = useLoadFormat();
  const delivery = deliveryTime(load);

  return (
    <TwoLineCell
      main={
        load.requestedPickupDate
          ? dayTime(load.requestedPickupDate)
          : <span style={MUTED}>{t("loadList.noSchedule")}</span>
      }
      sub={delivery ? t("loadList.deliverBefore", { time: delivery }) : null}
    />
  );
};

export const LoadCargoCell = ({ load }: LoadCellProps) => {
  const { t } = useTranslation();
  const { volume, weight } = useLoadFormat();
  return <TwoLineCell main={weight(load) ?? <span style={MISSING}>{t("loadList.noWeight")}</span>} sub={volume(load)} />;
};

export const LoadTypeCell = ({ load }: LoadCellProps) => {
  const { source, type } = useLoadFormat();
  return <TwoLineCell main={type(load)} sub={source(load)} />;
};

const EMPTY = <span className="table-cell-empty">—</span>;

export const LoadFeeCell = ({ load }: LoadCellProps) => {
  const format = useLoadFormat();
  const fee = format.fee(load);
  const km = format.distance(load);
  return <TwoLineCell main={fee ?? EMPTY} sub={km ? `${km} km` : null} />;
};

export const LoadStatusCell = ({ load }: LoadCellProps) => (
  <Flex align="flex-start" gap={4} vertical>
    <LoadStatusTags hasBlockingGaps={useRowNextStep(load).hasBlockingGaps} load={load} />
    {load.assignedTruckNumber ? (
      <span className="two-line-cell__sub tabular-nums">{load.assignedTruckNumber}</span>
    ) : null}
  </Flex>
);

export const LoadNextStepCell = ({ load }: LoadCellProps) => {
  const { t } = useTranslation();
  const { next } = useRowNextStep(load);
  if (!next) return EMPTY;

  const label = t(`loadList.nextSteps.${next.step}`);
  return (
    <Link aria-label={t("loadList.nextStepFor", { step: label, number: load.number })} to={next.to}>
      {label}
    </Link>
  );
};
