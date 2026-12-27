/** Các phần thông tin của một xe, dùng chung cho ngăn xem nhanh và hồ sơ xe. */
import { Alert, Button, Descriptions, Flex, Typography, type DescriptionsProps } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { recordPath, routes } from "@/constants/routes";
import { useTruckFormat } from "@/hooks/trucks/useTruckFormat";
import type { useTruckPapers } from "@/hooks/trucks/useTruckPapers";
import type { useTruckTrips } from "@/hooks/trucks/useTruckTrips";
import type { Document } from "@/types/documents/document.types";
import type { Truck } from "@/types/trucks/truck.types";
import { documentTypeLabelKey } from "@/utils/documents/documentType";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { displayValue } from "@/utils/formatters/display";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { isStatus } from "@/utils/statusMatch";
import { statusTone } from "@/utils/statusTone";
import { truckModel, truckPlate } from "@/utils/trucks/truckDisplay";

type Row = [key: string, value: ReactNode];
type TruckTrips = ReturnType<typeof useTruckTrips>;
type TruckPapers = ReturnType<typeof useTruckPapers>;

const usePaperText = () => {
  const { i18n, t } = useTranslation();
  const date = (value: string) => formatDateOnly(value, { locale: toIntlLocale(i18n.language) });
  const name = (paper: Document) => {
    const typeKey = documentTypeLabelKey(paper.type);
    return paper.description?.trim() || (typeKey && t(typeKey, { defaultValue: "" })) || paper.fileName;
  };
  return { date, name };
};

/** Vì sao xe không nhận được chuyến: tình trạng của xe và giấy tờ đã quá hạn. */
export const TruckAlerts = ({ papers, truck }: { papers: readonly Document[]; truck: Truck }) => {
  const { t } = useTranslation();
  const { date, name } = usePaperText();
  const blocked = (["OUT_OF_SERVICE", "MAINTENANCE"] as const).find((status) => isStatus(truck.status, status));
  const expired = papers.filter(({ expiryDate, expiryStatus }) => expiryDate && isStatus(expiryStatus, "EXPIRED"));

  if (!blocked && expired.length === 0) return null;
  return (
    <Flex gap={8} vertical>
      {expired.map((paper) => (
        <Alert
          key={paper.id}
          message={t("trucks.alert.expired", { date: date(paper.expiryDate ?? ""), name: name(paper) })}
          showIcon
          type="error"
        />
      ))}
      {blocked ? (
        <Alert description={t("trucks.alert.hint")} message={t(`trucks.alert.${blocked}`)} showIcon type="warning" />
      ) : null}
    </Flex>
  );
};

const DriverName = ({ id, name }: { id?: string | null; name?: string | null }) => {
  const { t } = useTranslation();
  if (!name?.trim()) return <>{t("trucks.info.none")}</>;
  return id ? <Link to={recordPath(routes.resources.drivers.show, id)}>{name}</Link> : <>{name}</>;
};

type SectionProps = Pick<DescriptionsProps, "title"> & { group: "activity" | "info"; rows: Row[] };

const Section = ({ group, rows, title }: SectionProps) => {
  const { t } = useTranslation();
  return (
    <Descriptions
      className="resource-detail-view"
      column={1}
      items={rows.map(([key, children]) => ({ children, key, label: t(`trucks.${group}.${key}`) }))}
      size="small"
      title={title}
    />
  );
};

interface TruckInfoProps {
  /** Tên phần; bỏ trống khi phần nằm trong thẻ đã có tên. */
  title?: string;
  truck: Truck;
}

export const TruckInfo = ({ title, truck }: TruckInfoProps) => {
  const { t } = useTranslation();
  const { body, capacity } = useTruckFormat();
  const text = (key: string, values?: Record<string, string>) => t(`trucks.info.${key}`, values);

  const hazmat = () => {
    if (!truck.adrEquipmentIsAdrCertified) return text("hazmatNo");
    const classes = truck.adrEquipmentAllowedClasses?.trim();
    return classes ? text("hazmatClasses", { classes }) : text("hazmatYes");
  };
  const orangePlate = truck.adrEquipmentOrangePlateNumber?.trim();

  return (
    <Section
      group="info"
      rows={[
        // Số hiệu trùng biển số thì không ghi hai lần.
        ...(truck.number === truckPlate(truck) ? [] : [["number", truck.number] satisfies Row]),
        ["body", body(truck)],
        ["model", displayValue(truckModel(truck))],
        ["vin", displayValue(truck.vin)],
        ["capacity", capacity(truck)],
        ["hazmat", hazmat()],
        ...(orangePlate ? [["orangePlate", orangePlate] satisfies Row] : []),
        ["mainDriver", <DriverName id={truck.mainDriverId} key="main" name={truck.mainDriverName} />],
        ["coDriver", <DriverName id={truck.secondaryDriverId} key="co" name={truck.secondaryDriverName} />],
      ]}
      title={title}
    />
  );
};

interface TruckActivityProps extends TruckInfoProps {
  trips: TruckTrips;
}

export const TruckActivity = ({ title, trips, truck }: TruckActivityProps) => {
  const { t } = useTranslation();
  const { number, place } = useTruckFormat();
  const text = (key: string, values?: Record<string, number | string>) => t(`trucks.activity.${key}`, values);
  const { canList, current, isError, isLoading, month } = trips;

  const whenLoaded = (value: ReactNode) => {
    if (isLoading) return t("asyncState.loading");
    return isError ? text("error") : value;
  };
  const tripRows: Row[] = [
    [
      "trip",
      whenLoaded(
        current ? (
          <Link to={recordPath(routes.resources.trips.show, String(current.id))}>{displayValue(current.number)}</Link>
        ) : (
          text("noTrip")
        ),
      ),
    ],
    ["month", whenLoaded(text("monthValue", { count: month.count, km: number(month.km) }))],
  ];

  return <Section group="activity" rows={[["place", place(truck)], ...(canList ? tripRows : [])]} title={title} />;
};

const PaperRow = ({ paper }: { paper: Document }) => {
  const { t } = useTranslation();
  const { date, name } = usePaperText();
  return (
    <Flex align="center" className="truck-paper" component="li" gap={8} justify="space-between">
      <TwoLineCell
        main={name(paper)}
        sub={paper.expiryDate ? t("trucks.papers.expires", { date: date(paper.expiryDate) }) : t("trucks.papers.noExpiry")}
      />
      {paper.expiryDate && paper.expiryStatus ? (
        <StatusTag label={t(`trucks.papers.${paper.expiryStatus}`)} tone={statusTone(paper.expiryStatus, "expiry")} />
      ) : null}
    </Flex>
  );
};

/** Người dùng không được xem tài liệu thì không có phần này. */
export const TruckPapersList = ({ papers }: { papers: TruckPapers }) => {
  const { t } = useTranslation();
  if (papers.isLoading) return <Typography.Text type="secondary">{t("asyncState.loading")}</Typography.Text>;
  if (papers.isError) {
    return (
      <Alert
        action={<Button onClick={papers.refetch} size="small">{t("actions.retry")}</Button>}
        message={t("trucks.papers.error")}
        showIcon
        type="warning"
      />
    );
  }
  if (papers.papers.length === 0) return <Typography.Text type="secondary">{t("trucks.papers.empty")}</Typography.Text>;
  return (
    <ul className="truck-papers">
      {papers.papers.map((paper) => <PaperRow key={paper.id} paper={paper} />)}
    </ul>
  );
};
