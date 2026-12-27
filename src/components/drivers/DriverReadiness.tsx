/** Giấy tờ và điều kiện nhận chuyến của tài xế, dùng chung cho ngăn xem nhanh và hồ sơ. */
import { Alert, Button, Flex, Tooltip, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { LinkButton } from "@/components/ui/LinkButton";
import { StatusTag } from "@/components/ui/StatusTag";
import { TagRows, type TagRow } from "@/components/ui/TagRows";
import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import type { DriverReadiness } from "@/hooks/drivers/useDriverReadiness";
import type { DriverVehicle } from "@/hooks/drivers/useDriverVehicles";
import type { DriverBlock } from "@/utils/drivers/driverPapers";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";

/** Giấy quá hạn thì báo đỏ và nói rõ chưa xếp chuyến được; sắp hết hạn thì nhắc trước. */
export const DriverPaperAlerts = ({ readiness }: { readiness: DriverReadiness }) => {
  const { t } = useTranslation();
  const { date, paperName } = useDriverFormat();
  const urgent = readiness.papers.filter(({ due }) => ["left", "over", "today"].includes(due.state));
  if (urgent.length === 0) return null;
  return (
    <Flex gap={8} vertical>
      {urgent.map(({ due, kind, paper }) => {
        const isOver = due.state === "over";
        const key = isOver ? "over" : due.state === "today" ? "today" : "soon";
        return (
          <Alert
            description={isOver ? t("drivers.alert.overHint") : t("drivers.alert.soonHint", { date: date(paper?.expiryDate ?? "") })}
            key={kind}
            message={t(`drivers.alert.${key}`, { count: due.days, name: paperName(kind) })}
            showIcon
            type={isOver ? "error" : "warning"}
          />
        );
      })}
    </Flex>
  );
};

export const DriverPaperRows = ({ readiness }: { readiness: DriverReadiness }) => {
  const { t } = useTranslation();
  const { date, due: dueText, paperName } = useDriverFormat();
  const { data, isError, isLoading, papers, refetch } = readiness;

  if (isLoading) return <Typography.Text type="secondary">{t("asyncState.loading")}</Typography.Text>;
  if (isError || !data) {
    return (
      <Alert
        action={<Button onClick={refetch} size="small">{t("actions.retry")}</Button>}
        message={t("drivers.quick.papersError")}
        showIcon
        type="warning"
      />
    );
  }
  const leave = data.status?.leaveBalanceDays;
  const rows: TagRow[] = papers.map(({ due, kind, paper }) => ({
    key: kind,
    main: kind === "LICENSE" && data.license ? t("drivers.paper.licenseClass", { value: data.license.licenseClass }) : paperName(kind),
    sub: paper ? t("drivers.paper.expires", { date: date(paper.expiryDate) }) : t("drivers.paper.missing"),
    tag: <StatusTag label={dueText(due)} tone={due.tone} />,
  }));
  if (leave != null) {
    rows.push({
      key: "leave",
      main: t("drivers.quick.leave"),
      tag: <StatusTag label={t("drivers.quick.leaveLeft", { count: Number(leave) })} tone={Number(leave) > 0 ? "success" : "neutral"} />,
    });
  }
  return <TagRows rows={rows} />;
};

const useBlockReason = (block: DriverBlock | null) => {
  const { t } = useTranslation();
  const { paperName } = useDriverFormat();
  if (!block) return undefined;
  return block.kind === "paper"
    ? t("drivers.blocked.paper", { name: paperName(block.paper) })
    : t(`drivers.blocked.${block.availability}`);
};

interface DriverTripButtonProps {
  assigned?: DriverVehicle;
  readiness: DriverReadiness;
}

/** Người đang chạy thì theo dõi chuyến, còn lại thì xếp chuyến. Không đủ điều kiện thì khóa và nói lý do. */
export const DriverTripButton = ({ assigned, readiness }: DriverTripButtonProps) => {
  const { t } = useTranslation();
  const reason = useBlockReason(readiness.block);
  if (assigned?.vehicle.trip) {
    return (
      <LinkButton to={buildTmsUrl("liveTracking", { truckId: assigned.vehicle.truck.id })} type="primary">
        {t("drivers.track")}
      </LinkButton>
    );
  }
  if (reason) {
    return (
      <Tooltip title={reason}>
        <Button aria-label={`${t("drivers.dispatch")}. ${reason}`} disabled type="primary">{t("drivers.dispatch")}</Button>
      </Tooltip>
    );
  }
  return <LinkButton to={buildTmsUrl("dispatch")} type="primary">{t("drivers.dispatch")}</LinkButton>;
};
