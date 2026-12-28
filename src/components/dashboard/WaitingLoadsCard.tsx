/** Đơn chưa có xe, gần giờ lấy nhất đứng đầu, kèm xe mà AI đang đề xuất. */
import { RobotOutlined } from "@ant-design/icons";
import { Table, theme, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { OverviewCard } from "@/components/dashboard/OverviewCard";
import { LinkButton } from "@/components/ui/LinkButton";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { loadShowPath, routes } from "@/constants/routes";
import { TMS_RISK_WINDOW_HOURS } from "@/constants/tms";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { CardState } from "@/types/dashboard/overview.types";
import type { Load } from "@/types/loads/load.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import { placeName } from "@/utils/loads/loadListRow";
import { milesToKm } from "@/utils/loads/loadUnits";
import { statusColors } from "@/utils/status/statusPalette";

const SHOWN_LOADS = 4;

const pickupTime = ({ requestedPickupDate }: Load) =>
  requestedPickupDate ? Date.parse(requestedPickupDate) : Number.POSITIVE_INFINITY;

interface WaitingLoadsCardProps {
  now: number;
  state: CardState;
  suggestions: readonly TmsAiSuggestion[];
  total: number;
  waiting: readonly Load[];
}

export const WaitingLoadsCard = ({ now, state, suggestions, total, waiting }: WaitingLoadsCardProps) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const { clock, duration, number } = useOverviewFormat();
  const { fee, weight } = useLoadFormat();
  const text = (key: string, values?: Record<string, unknown>) => t(`overview.waiting.${key}`, values);

  const rows = [...waiting].sort((left, right) => pickupTime(left) - pickupTime(right)).slice(0, SHOWN_LOADS);
  const rest = Math.max(total, waiting.length) - rows.length;
  const proposed = [...suggestions]
    .sort((left, right) => (left.rank ?? 99) - (right.rank ?? 99))
    .flatMap((suggestion) => {
      const load = waiting.find(({ id }) => id === suggestion.loadId);
      return load ? [{ load, suggestion }] : [];
    })[0];
  const colors = statusColors("suggestion", token);

  const pickupTag = (load: Load) => {
    if (!load.weightLbs) return <StatusTag label={t("loadList.noWeight")} tone="warning" />;
    const minutes = Math.floor((pickupTime(load) - now) / 60_000);
    if (!(minutes <= TMS_RISK_WINDOW_HOURS * 60)) return null;
    return (
      <StatusTag
        label={text(minutes < 0 ? "over" : "left", { duration: duration(minutes) })}
        tone={minutes < 0 ? "error" : "urgent"}
      />
    );
  };

  const columns: ColumnsType<Load> = [
    {
      key: "order",
      render: (_, load) => (
        <TwoLineCell main={<Link to={loadShowPath(load.id)}>{load.number}</Link>} sub={load.customerName} />
      ),
      title: text("order"),
    },
    {
      key: "route",
      render: (_, load) => (
        <TwoLineCell
          main={t("overview.trips.routeValue", {
            from: placeName(load.originAddressCity) || t("loadList.noPlace"),
            to: placeName(load.destinationAddressCity) || t("loadList.noPlace"),
          })}
          sub={[load.name, weight(load)].filter(Boolean).join(", ")}
        />
      ),
      title: text("route"),
    },
    {
      key: "pickup",
      render: (_, load) => (
        <div className="overview-tags">
          {load.requestedPickupDate ? clock(load.requestedPickupDate) : text("noPickup")}
          {pickupTag(load)}
        </div>
      ),
      title: text("pickup"),
    },
    { align: "right", key: "fee", render: (_, load) => fee(load) ?? "", title: text("fee") },
  ];

  const reason = proposed && [
    proposed.suggestion.driverName,
    proposed.suggestion.metrics?.deadheadMiles != null
      ? text("distance", { km: number(milesToKm(proposed.suggestion.metrics.deadheadMiles)) })
      : null,
  ].filter(Boolean).join(", ");

  return (
    <OverviewCard
      empty={text("empty")}
      extra={<LinkButton size="small" to={routes.tmsFlow.dispatch} type="primary">{t("overview.dispatch")}</LinkButton>}
      isEmpty={waiting.length === 0}
      isFlush
      size="half"
      state={state}
      title={text("title")}
    >
      <Table<Load>
        columns={columns}
        dataSource={rows}
        pagination={false}
        rowKey="id"
        scroll={{ x: 540 }}
        size="middle"
      />
      {rest > 0 ? (
        <div className="overview-card__more">
          <Link to={routes.tmsFlow.dispatch}>{text("more", { count: rest })}</Link>
        </div>
      ) : null}
      {proposed ? (
        <div className="overview-suggestion" style={{ background: colors.background, borderColor: colors.border }}>
          <RobotOutlined aria-label={t("overview.tasks.aiLabel")} role="img" style={{ color: colors.text }} />
          <div>
            <strong>
              {text("suggestion", { number: proposed.load.number, truck: proposed.suggestion.truckNumber ?? "" })}
            </strong>
            {reason ? <Typography.Text type="secondary">{reason}</Typography.Text> : null}
          </div>
          <LinkButton size="small" to={`${routes.tmsFlow.dispatch}?shipment=${encodeURIComponent(proposed.load.id)}`}>
            {text("view")}
          </LinkButton>
        </div>
      ) : null}
    </OverviewCard>
  );
};
