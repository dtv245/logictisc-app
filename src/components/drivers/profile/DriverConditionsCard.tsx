/** Đủ điều kiện nhận chuyến chưa, từng điều kiện đạt hay không và vì sao. */
import { CheckCircleFilled, CloseCircleFilled, ExclamationCircleFilled } from "@ant-design/icons";
import { Alert, Button, Card, Flex, Skeleton, theme } from "antd";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { WEEKLY_WORK_MINUTES } from "@/constants/workHours";
import { useDriverAccess } from "@/hooks/drivers/useDriverAccess";
import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import type { DriverHours } from "@/hooks/drivers/useDriverHours";
import type { DriverReadiness } from "@/hooks/drivers/useDriverReadiness";
import type { DriverTrips } from "@/hooks/drivers/useDriverTrips";
import type { OpenRecordAction } from "@/types/drivers/driverRecordAction.types";
import { driverConditions, type ConditionState } from "@/utils/drivers/driverConditions";
import { displayValue } from "@/utils/formatters/display";
import { statusColors } from "@/utils/statusPalette";

const ICONS = { fail: CloseCircleFilled, ok: CheckCircleFilled, warn: ExclamationCircleFilled } as const;
const TONES = { fail: "error", ok: "success", warn: "warning" } as const;

const ConditionIcon = ({ state }: { state: ConditionState }) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const Icon = ICONS[state];
  return (
    <Icon
      aria-label={t(`driverProfile.conditions.state.${state}`)}
      style={{ color: statusColors(TONES[state], token).text, marginBlockStart: 4 }}
    />
  );
};

interface DriverConditionsCardProps {
  hours: DriverHours;
  onAction: OpenRecordAction;
  readiness: DriverReadiness;
  trips: DriverTrips;
}

export const DriverConditionsCard = ({ hours, onAction, readiness, trips }: DriverConditionsCardProps) => {
  const { t } = useTranslation();
  const { date, due: dueText, duration, paperName } = useDriverFormat();
  const { canEdit } = useDriverAccess();
  const { data, isError, papers, refetch } = readiness;
  const text = (key: string, values?: Record<string, string>) => t(`driverProfile.conditions.${key}`, values);

  if (isError) {
    return (
      <Card title={t("drivers.quick.ready")}>
        <Alert
          action={<Button onClick={refetch} size="small">{t("actions.retry")}</Button>}
          message={t("drivers.quick.papersError")}
          showIcon
          type="warning"
        />
      </Card>
    );
  }
  if (!data) return <Card title={t("drivers.quick.ready")}><Skeleton active paragraph={{ rows: 4 }} title={false} /></Card>;

  const weekMinutes = hours.data?.week.summary.totalNetWorkMinutes;
  const conditions = driverConditions({
    availability: data.status?.availability,
    hasOpenTrip: trips.current !== undefined,
    healthConclusion: data.health?.conclusion,
    papers,
    weekMinutes,
  });
  const label = (kind: (typeof conditions)[number]["kind"]): { main: string; sub?: string } => {
    const paper = papers.find((item) => item.kind === kind);
    if (paper) {
      const main = kind === "LICENSE" && data.license
        ? t("drivers.paper.licenseClass", { value: data.license.licenseClass })
        : paperName(paper.kind);
      if (!paper.paper) return { main, sub: t("drivers.paper.missing") };
      if (kind === "HEALTH_CHECK" && data.health?.conclusion === "UNFIT") return { main, sub: text("unfit") };
      const expires = t("drivers.paper.expires", { date: date(paper.paper.expiryDate) });
      return { main, sub: paper.due.state === "VALID" ? expires : `${dueText(paper.due)}, ${expires.toLocaleLowerCase()}` };
    }
    if (kind === "availability") {
      const availability = data.status?.availability;
      return {
        main: t(`drivers.availability.${availability ?? "none"}`),
        sub: text(availability ? `availability.${availability}` : "availability.none"),
      };
    }
    if (kind === "trip") {
      const { current } = trips;
      return current
        ? { main: text("busy"), sub: t("trucks.place.trip", { number: displayValue(current.number) }) }
        : { main: text("free"), sub: text("freeHint") };
    }
    return {
      main: text("week"),
      sub: text("weekValue", { duration: duration(weekMinutes ?? 0), limit: duration(WEEKLY_WORK_MINUTES) }),
    };
  };
  const passed = conditions.filter(({ state }) => state === "ok").length;

  return (
    <Card
      extra={
        <Flex align="center" gap={8} wrap>
          <StatusTag
            label={text("passed", { count: String(passed), total: String(conditions.length) })}
            tone={passed === conditions.length ? "success" : "warning"}
          />
          {canEdit ? (
            <Button
              onClick={() => onAction({ kind: "edit", record: data.status ? { ...data.status } : undefined, section: "operational-status" })}
              size="small"
            >
              {t("driverProfile.edit.operational-status")}
            </Button>
          ) : null}
        </Flex>
      }
      title={t("drivers.quick.ready")}
    >
      <ul className="condition-list">
        {conditions.map(({ kind, state }) => (
          <Flex align="flex-start" component="li" gap={12} key={kind}>
            <ConditionIcon state={state} />
            <TwoLineCell {...label(kind)} />
          </Flex>
        ))}
      </ul>
    </Card>
  );
};
