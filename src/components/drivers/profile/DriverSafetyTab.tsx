/** Tab Vi phạm và tai nạn. */
import { Alert, Flex, Table, type TableColumnsType } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { RecordArea } from "@/components/drivers/profile/RecordArea";
import { RecordCard } from "@/components/drivers/profile/RecordCard";
import { RecordMenu } from "@/components/drivers/profile/RecordMenu";
import { RetiredTag } from "@/components/drivers/profile/RetiredTag";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { recordPath, routes } from "@/constants/routes";
import { useDriverRecords } from "@/hooks/drivers/useDriverRecords";
import { useDriverRecordText } from "@/hooks/drivers/useDriverRecordText";
import type { DriverAccidentView, DriverViolationView } from "@/types/drivers/driver-profile.types";
import type { OpenRecordAction } from "@/types/drivers/driverRecordAction.types";
import { displayValue } from "@/utils/formatters/display";
import { statusTone } from "@/utils/status/statusTone";

interface DriverSafetyTabProps {
  driverId: string;
  onAction: OpenRecordAction;
}

const TripLink = ({ tripId }: { tripId: string | null }) => {
  const { t } = useTranslation();
  if (!tripId) return "—";
  return <Link to={recordPath(routes.resources.trips.show, tripId)}>{t("driverProfile.values.openTrip")}</Link>;
};

export const DriverSafetyTab = ({ driverId, onAction }: DriverSafetyTabProps) => {
  const { t } = useTranslation();
  const { choice, money, moment } = useDriverRecordText();
  const violations = useDriverRecords(driverId, "violations");
  const accidents = useDriverRecords(driverId, "accidents");
  const title = (key: string) => t(`driverProfile.safety.${key}`);
  const status = (value: string) => <StatusTag label={choice(value)} tone={statusTone(value, "incidents")} />;

  const violationColumns: TableColumnsType<DriverViolationView> = [
    { key: "date", title: title("date"), render: (_, item) => moment(item.violationDate) },
    {
      key: "type",
      title: title("fault"),
      render: (_, item) => <TwoLineCell main={item.violationType} sub={item.description} />,
    },
    { key: "trip", title: title("trip"), render: (_, item) => <TripLink tripId={item.tripId} /> },
    { align: "right", key: "fine", title: title("fine"), render: (_, item) => money(item.fineAmount, item.fineCurrency) },
    { key: "status", title: title("status"), render: (_, item) => (item.active ? status(item.resolutionStatus) : <RetiredTag />) },
    {
      key: "actions",
      width: 56,
      render: (_, item) => (
        <RecordMenu name={item.violationType} onAction={onAction} record={{ ...item }} section="violations" />
      ),
    },
  ];
  const accidentColumns: TableColumnsType<DriverAccidentView> = [
    { key: "date", title: title("date"), render: (_, item) => moment(item.accidentDateTime) },
    { dataIndex: "accidentType", key: "type", title: title("type") },
    { dataIndex: "severity", key: "severity", title: title("severity") },
    { key: "place", title: title("place"), render: (_, item) => displayValue(item.address) },
    { key: "trip", title: title("trip"), render: (_, item) => <TripLink tripId={item.tripId} /> },
    {
      key: "injuries",
      title: title("injuries"),
      render: (_, { anyInjuries, numberOfInjuries }) => {
        if (!anyInjuries) return t("driverProfile.values.no");
        return numberOfInjuries ? t("driverProfile.safety.people", { count: numberOfInjuries }) : t("driverProfile.values.yes");
      },
    },
    { align: "right", key: "damage", title: title("damage"), render: (_, item) => money(item.estimatedDamageCost) },
    { key: "status", title: title("status"), render: (_, item) => status(item.status) },
    {
      key: "actions",
      width: 56,
      render: (_, item) => (
        <RecordMenu name={item.accidentType} onAction={onAction} record={{ ...item }} section="accidents" />
      ),
    },
  ];

  const table = { pagination: false, rowKey: "id", scroll: { x: "max-content" }, size: "middle" } as const;
  return (
    <Flex gap={16} vertical>
      <RecordCard isTable onAction={onAction} section="violations">
        <RecordArea inTable queries={[violations]}>
          <Table<DriverViolationView>
            {...table}
            columns={violationColumns}
            dataSource={violations.data?.items}
            locale={{ emptyText: t("driverProfile.empty.violations") }}
          />
        </RecordArea>
      </RecordCard>
      <RecordCard isTable onAction={onAction} section="accidents">
        <RecordArea inTable queries={[accidents]}>
          <Table<DriverAccidentView>
            {...table}
            columns={accidentColumns}
            dataSource={accidents.data?.items}
            locale={{ emptyText: t("driverProfile.empty.accidents") }}
          />
        </RecordArea>
      </RecordCard>
      <Alert message={t("driverProfile.safety.noFineDeduction")} showIcon type="info" />
    </Flex>
  );
};
