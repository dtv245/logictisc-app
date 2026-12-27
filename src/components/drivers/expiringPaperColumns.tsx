/** Cột của bảng Giấy tờ đến hạn. */
import type { ColumnsType } from "antd/es/table";
import type { TFunction } from "i18next";
import { Link } from "react-router-dom";

import { LinkButton } from "@/components/ui/LinkButton";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { recordPath, routes } from "@/constants/routes";
import type { ExpiringPaper } from "@/hooks/drivers/useExpiringPapers";
import type { DriverExpiringType } from "@/types/drivers/driver-profile.types";
import { expiryTone } from "@/utils/drivers/driverPapers";

export const EXPIRING_TYPES: readonly DriverExpiringType[] = [
  "LICENSE", "LICENSE_MEDICAL_CERTIFICATE", "HEALTH_CHECK", "CERTIFICATION", "CONTRACT", "HEALTH_INSURANCE", "DOCUMENT",
];

const papersPath = (driverId: string) => `${recordPath(routes.resources.drivers.show, driverId)}?tab=papers`;

const leftLabel = (days: number, t: TFunction) => {
  if (days === 0) return t("drivers.paper.state.today");
  return t(`drivers.paper.state.${days < 0 ? "over" : "left"}`, { count: Math.abs(days) });
};

interface ExpiringPaperColumnsOptions {
  date: (value: string) => string;
  t: TFunction;
  type?: DriverExpiringType;
}

export const expiringPaperColumns = ({ date, t, type }: ExpiringPaperColumnsOptions): ColumnsType<ExpiringPaper> => [
  {
    key: "owner",
    render: (_, { driverId, driverName }) => (
      <TwoLineCell main={<Link to={papersPath(driverId)}>{driverName}</Link>} sub={t("expiringPapers.driver")} />
    ),
    title: t("expiringPapers.columns.owner"),
  },
  {
    filterMultiple: false,
    filteredValue: type ? [type] : null,
    filters: EXPIRING_TYPES.map((value) => ({ text: t(`drivers.paper.${value}`), value })),
    key: "type",
    render: (_, row) => t(`drivers.paper.${row.type}`),
    title: t("expiringPapers.columns.paper"),
  },
  { key: "expiry", render: (_, { expiryDate }) => date(expiryDate), title: t("expiringPapers.columns.expiry") },
  {
    key: "left",
    render: (_, { daysUntilExpiry }) => <StatusTag label={leftLabel(daysUntilExpiry, t)} tone={expiryTone(daysUntilExpiry)} />,
    title: t("expiringPapers.columns.left"),
  },
  {
    key: "update",
    render: (_, { driverId, driverName }) => (
      <LinkButton aria-label={t("expiringPapers.updateOf", { name: driverName })} size="small" to={papersPath(driverId)}>
        {t("expiringPapers.update")}
      </LinkButton>
    ),
    title: t("expiringPapers.columns.action"),
  },
];
