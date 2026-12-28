/** Ngăn xem lãi lỗ một đơn: vì sao lỗ và có thể làm gì. Câu chữ dựng từ số liệu, không qua AI. */
import { useCan } from "@refinedev/core";
import { Alert, Descriptions, Flex, Skeleton, Typography } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { EmptyState } from "@/components/ui/EmptyState";
import { QueryErrorState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { StatusTag } from "@/components/ui/StatusTag";
import { loadShowPath } from "@/constants/routes";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useOneLoadProfit } from "@/hooks/profitability/useProfitReports";
import { useProfitText } from "@/hooks/profitability/useProfitText";
import { useQuickViewRecord } from "@/hooks/crud/useQuickViewRecord";
import type { Load } from "@/types/loads/load.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { COST_KINDS, lossReason, type LoadProfitRow } from "@/utils/profitability/profitRows";
import { placeName } from "@/utils/loads/loadListRow";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";

const ProfitTag = ({ row }: { row: LoadProfitRow }) => {
  const { t } = useTranslation();
  const { money } = useLoadFormat();
  const { currency, profit } = row;
  if (profit === null) return <StatusTag label={t("profit.drawer.unknown")} tone="neutral" />;
  if (profit === 0) return <StatusTag label={t("profit.drawer.breakEven")} tone="neutral" />;
  const isLoss = profit < 0;
  return (
    <StatusTag
      label={t(`profit.drawer.${isLoss ? "loss" : "profit"}`, { amount: money(Math.abs(profit), currency) })}
      tone={isLoss ? "error" : "success"}
    />
  );
};

interface ProfitContentProps {
  load?: Load;
  /** Tỉnh giao hàng, nơi xe bắt đầu chiều về. */
  place?: string;
  row: LoadProfitRow;
  /** Các đơn cùng trang, để so tỷ lệ chi phí. */
  rows: readonly LoadProfitRow[];
}

const Notices = ({ place, row, rows }: Omit<ProfitContentProps, "load">) => {
  const { t } = useTranslation();
  const { missing } = useProfitText();
  const text = (key: string, values?: Record<string, unknown>) => t(`profit.drawer.${key}`, values);
  const reason = lossReason(row, rows);

  if (row.gaps.includes("invoice")) return <Alert description={text("noInvoiceBody")} message={t("profit.gaps.noInvoice")} showIcon type="info" />;
  if (row.gaps.includes("cost")) return <Alert description={text("noCostBody")} message={t("profit.gaps.noCost")} showIcon type="info" />;
  return (
    <>
      {row.gaps.length > 0 ? (
        <Alert description={text("missingBody", { items: missing(row) })} message={text("missing")} showIcon type="warning" />
      ) : null}
      {reason ? (
        <>
          <Alert
            description={text(
              reason.others === null ? "whyBody" : reason.others.min === reason.others.max ? "whySame" : "whyRange",
              { ...reason.others, kind: text(`kinds.${reason.kind}`), percent: reason.percent },
            )}
            message={text("why")}
            showIcon
            type="error"
          />
          <Alert description={place ? text("whatBody", { place }) : text("whatPlain")} message={text("what")} showIcon type="info" />
        </>
      ) : null}
    </>
  );
};

const ProfitContent = ({ load, place, row, rows }: ProfitContentProps) => {
  const { t } = useTranslation();
  const { money } = useLoadFormat();
  const { instantDay } = useCustomerFormat();
  const amount = (value: number) => money(value, row.currency);
  const text = (key: string) => t(`profit.drawer.${key}`);

  const about: [string, ReactNode][] = load
    ? [
        ["route", t("profit.route", {
          from: placeName(load.originAddressCity, load.originAddressState) || t("loadList.noPlace"),
          to: placeName(load.destinationAddressCity, load.destinationAddressState) || t("loadList.noPlace"),
        })],
        ["customer", load.customerName],
        ["day", load.requestedPickupDate && instantDay(load.requestedPickupDate)],
        ["truck", load.assignedTruckNumber],
      ]
    : [];
  const figures = [
    ...(row.quoted ? [{ children: amount(row.quoted), key: "quoted", label: text("quoted") }] : []),
    { children: amount(row.revenue), key: "revenue", label: text("revenue") },
    ...COST_KINDS.filter((kind) => row.costs[kind] > 0).map((kind) => ({
      children: amount(row.costs[kind]), key: kind, label: text(`kinds.${kind}`),
    })),
    { children: amount(row.cost), key: "cost", label: text("cost") },
    {
      children: row.profit === null ? "—" : (
        <Typography.Text strong type={row.profit < 0 ? "danger" : "success"}>{amount(row.profit)}</Typography.Text>
      ),
      key: "profit",
      label: text("profitLine"),
    },
  ];

  return (
    <Flex gap={16} vertical>
      {about.length > 0 ? (
        <Descriptions
          className="resource-detail-view"
          column={1}
          items={about.map(([key, children]) => ({ children: children || "—", key, label: text(key) }))}
          size="small"
        />
      ) : null}
      <Descriptions className="money-summary" column={1} items={figures} size="small" />
      <Notices place={place} row={row} rows={rows} />
      <Typography.Text type="secondary">{text("note")}</Typography.Text>
    </Flex>
  );
};

interface ProfitDrawerProps {
  /** Đơn đang xem; bỏ trống là ngăn đóng. */
  id?: string;
  onClose: () => void;
  rows: readonly LoadProfitRow[];
}

export const ProfitDrawer = ({ id, onClose, rows }: ProfitDrawerProps) => {
  const { t } = useTranslation();
  const { record: load, shownId } = useQuickViewRecord<Load>("loads", id);
  const canDispatch = useCan({ action: "list", resource: "loads" }).data?.can === true;
  const listed = rows.find(({ key }) => key === shownId);
  const single = useOneLoadProfit(listed ? undefined : shownId);
  const row = listed ?? single.rows?.find(({ key }) => key === shownId);
  const place = load?.destinationAddressState?.trim() || load?.destinationAddressCity?.trim();

  const body = () => {
    if (row) return <ProfitContent load={load} place={place} row={row} rows={rows} />;
    if (single.error) {
      return (
        <QueryErrorState
          description={apiErrorText(single.error, t, t("crud.loadError"))}
          onRetry={single.refetch}
          retrying={single.isFetching}
        />
      );
    }
    return single.rows ? <EmptyState title={t("profit.drawer.notFound")} /> : <Skeleton active paragraph={{ rows: 6 }} />;
  };

  return (
    <QuickViewDrawer
      footer={load ? (
        <>
          <LinkButton to={loadShowPath(load.id)}>{t("profit.drawer.openLoad")}</LinkButton>
          {canDispatch && place ? (
            <LinkButton to={buildTmsUrl("dispatch", { from: place })} type="primary">{t("profit.drawer.returnLoads")}</LinkButton>
          ) : null}
        </>
      ) : null}
      onClose={onClose}
      open={Boolean(id)}
      tag={row ? <ProfitTag row={row} /> : null}
      title={t("profit.drawer.title", { number: row?.number ?? load?.number ?? "" }).trim()}
    >
      {body()}
    </QuickViewDrawer>
  );
};
