/** Các ô của bảng đơn hàng. Số liệu backend (dặm, pound, ft³) đổi sang km, kg, m³ khi hiện. */
import { useCan } from "@refinedev/core";
import { Flex } from "antd";
import { useMemo, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { useResourceAction } from "@/components/crud/ResourceActionContext";
import { useTableData } from "@/components/crud/TableDataContext";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { loadShowPath } from "@/constants/routes";
import { useAiFeatures } from "@/hooks/ai/useAiFeatures";
import { useLoadsAiOverview } from "@/hooks/ai/useLoadsAiOverview";
import { useMinuteClock } from "@/hooks/useMinuteClock";
import { translateOptional } from "@/locales";
import type { Load } from "@/types/loads/load.types";
import type { StatusTone } from "@/types/status.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { formatMoney } from "@/utils/formatters/money";
import { loadAlert, loadNextStep, shortDuration, type LoadAlert } from "@/utils/loads/loadListRow";
import { cubicFeetToCubicMeters, lbsToKg, milesToKm } from "@/utils/loads/loadUnits";
import { loadStatusLabel } from "@/utils/loads/loadStatusLabel";
import { statusTone } from "@/utils/statusTone";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";

interface LoadCellProps {
  load: Load;
}

const MUTED = { color: "var(--color-text-secondary)" };
const MISSING = { color: "var(--color-error)" };

const useLocale = () => toIntlLocale(useTranslation().i18n.language);

/** Hỏi một lần cho cả trang bảng: mọi ô cùng dùng một danh sách mã nên chung một lượt gọi. */
const useHasBlockingGaps = (loadId: string): boolean => {
  const { enabled } = useAiFeatures();
  const rows = useTableData();
  const loadIds = useMemo(() => rows.map((row) => String(row.id)), [rows]);
  const { getOverview } = useLoadsAiOverview(loadIds, enabled);
  return (getOverview(loadId)?.blockingGapsCount ?? 0) > 0;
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

const place = (...parts: (string | null | undefined)[]) =>
  [...new Set(parts.map((part) => part?.trim()).filter(Boolean))].join(", ");

export const LoadRouteCell = ({ load }: LoadCellProps) => {
  const { t } = useTranslation();
  const origin = place(load.originAddressCity, load.originAddressState) || t("loadList.noPlace");
  const destination = place(load.destinationAddressCity, load.destinationAddressState) || t("loadList.noPlace");
  return <TwoLineCell main={origin} sub={t("loadList.toDestination", { place: destination })} />;
};

const DAY: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit" };
const TIME: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };

/** Ghép tay ngày và giờ vì `Intl` đảo thứ tự (giờ trước ngày) ở tiếng Việt. */
const useShortTime = () => {
  const locale = useLocale();
  const day = (value: string) => formatDateTime(value, { locale, format: DAY }).replace("-", "/");
  const time = (value: string) => formatDateTime(value, { locale, format: TIME });
  return { day, time, dayTime: (value: string) => `${day(value)} ${time(value)}` };
};

export const LoadScheduleCell = ({ load }: LoadCellProps) => {
  const { t } = useTranslation();
  const { day, dayTime, time } = useShortTime();
  const { requestedDeliveryDate: delivery, requestedPickupDate: pickup } = load;
  const sameDay = pickup && delivery && day(pickup) === day(delivery);

  return (
    <TwoLineCell
      main={pickup ? dayTime(pickup) : <span style={MUTED}>{t("loadList.noSchedule")}</span>}
      sub={delivery ? t("loadList.deliverBefore", { time: sameDay ? time(delivery) : dayTime(delivery) }) : null}
    />
  );
};

export const LoadCargoCell = ({ load }: LoadCellProps) => {
  const { t } = useTranslation();
  const locale = useLocale();
  const { volumeCuft, weightLbs } = load;
  const weight = weightLbs ? `${Math.round(lbsToKg(weightLbs)).toLocaleString(locale)} kg` : null;
  const volume = volumeCuft
    ? `${cubicFeetToCubicMeters(volumeCuft).toLocaleString(locale, { maximumFractionDigits: 1 })} m³`
    : null;
  return (
    <TwoLineCell
      main={weight ?? <span style={MISSING}>{t("loadList.noWeight")}</span>}
      sub={volume}
    />
  );
};

export const LoadTypeCell = ({ load }: LoadCellProps) => {
  const { i18n, t } = useTranslation();
  const label = (group: "types" | "sources", value: string) =>
    translateOptional(i18n, (key) => t(key), `loadList.${group}.${value.toUpperCase()}`, value);
  return <TwoLineCell main={label("types", load.type)} sub={label("sources", load.source)} />;
};

export const LoadTruckCell = ({ load }: LoadCellProps) => {
  const { t } = useTranslation();
  return load.assignedTruckNumber ? (
    <span className="tabular-nums">{load.assignedTruckNumber}</span>
  ) : (
    <span style={MUTED}>{t("loadList.noTruck")}</span>
  );
};

export const LoadDistanceCell = ({ load }: LoadCellProps) => {
  const locale = useLocale();
  return load.distance ? (
    <>{Math.round(milesToKm(load.distance)).toLocaleString(locale)}</>
  ) : (
    <span className="table-cell-empty">—</span>
  );
};

/** Tiền Việt chỉ ghi số cho gọn; tiền khác luôn kèm đơn vị để không đọc nhầm. */
export const LoadFeeCell = ({ load }: LoadCellProps) => {
  const locale = useLocale();
  const { deliveryCostAmount: amount, deliveryCostCurrency: currency } = load;
  if (!amount) return <span className="table-cell-empty">—</span>;
  return <>{!currency || currency === "VND" ? amount.toLocaleString(locale) : formatMoney(amount, { currency, locale })}</>;
};

const ALERT_TONES: Record<LoadAlert["kind"], StatusTone> = {
  pickupLate: "error",
  deliveryLate: "error",
  missingInfo: "warning",
  pickupSoon: "urgent",
};

export const LoadStatusCell = ({ load }: LoadCellProps) => {
  const { t } = useTranslation();
  const now = useMinuteClock();
  const alert = loadAlert(load, useHasBlockingGaps(load.id), now);
  const duration = alert && "minutes" in alert ? shortDuration(alert.minutes) : null;

  return (
    <Flex align="flex-start" gap={4} vertical>
      <StatusTag label={loadStatusLabel(load.status, t)} tone={statusTone(load.status, "loads")} />
      {alert ? (
        <StatusTag
          label={t(`loadList.alerts.${alert.kind}`, {
            duration: duration ? t(`loadList.duration.${duration.key}`, duration.values) : "",
          })}
          tone={ALERT_TONES[alert.kind]}
        />
      ) : null}
    </Flex>
  );
};

export const LoadNextStepCell = ({ load }: LoadCellProps) => {
  const { t } = useTranslation();
  const { data: invoiceAccess } = useCan({ action: "BILLING_GENERATE", resource: "invoices" });
  const step = loadNextStep(load, useHasBlockingGaps(load.id));
  if (!step || (step === "invoice" && invoiceAccess?.can !== true)) {
    return <span className="table-cell-empty">—</span>;
  }

  const paths = {
    complete: loadShowPath(load.id, "ai"),
    dispatch: buildTmsUrl("dispatch", { shipmentId: load.id }),
    track: buildTmsUrl("liveTracking", { shipmentId: load.id, truckId: load.assignedTruckId }),
    invoice: loadShowPath(load.id, "financial"),
  };
  const label = t(`loadList.nextSteps.${step}`);
  return (
    <Link aria-label={t("loadList.nextStepFor", { step: label, number: load.number })} to={paths[step]}>
      {label}
    </Link>
  );
};
