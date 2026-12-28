/** Bảng chọn đơn cho hóa đơn. Mỗi hóa đơn gắn tối đa một đơn vì backend chưa gộp nhiều đơn. */
import { Alert, Button, Card, Skeleton, Table, Typography, type CheckboxProps, type TableColumnsType } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { LinkButton } from "@/components/ui/LinkButton";
import { StatusTag } from "@/components/ui/StatusTag";
import { loadShowPath, recordPath, routes } from "@/constants/routes";
import { ACTIVITY_LIMIT } from "@/hooks/customers/useCustomerActivity";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import type { InvoiceableLoads } from "@/hooks/invoices/useInvoiceableLoads";
import { useLoadPods } from "@/hooks/invoices/useLoadPods";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { Load } from "@/types/loads/load.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { loadDay } from "@/utils/customers/customerActivity";
import { placeName } from "@/utils/loads/loadListRow";

interface InvoiceLoadsSectionProps {
  hasCustomer: boolean;
  loads: InvoiceableLoads;
  onSelect: (load: Load | undefined) => void;
}

const PAGE_SIZE = 10;

export const InvoiceLoadsSection = ({ hasCustomer, loads, onSelect }: InvoiceLoadsSectionProps) => {
  const { t } = useTranslation();
  const { instantDay } = useCustomerFormat();
  const { fee } = useLoadFormat();
  const [openPage, setOpenPage] = useState(1);
  const { drafts, error, isLoading, isPartial, refetch, rows, selected } = loads;
  const page = Math.min(openPage, Math.max(1, Math.ceil(rows.length / PAGE_SIZE)));
  const shown = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pods = useLoadPods(shown.map(({ id }) => id));
  const text = (key: string, values?: Record<string, number | string>) => t(`invoices.form.loads.${key}`, values);

  const isSelectable = ({ id }: Load) => pods.get(id) !== "missing" && pods.get(id) !== "checking";
  const blocked = shown.filter(({ id }) => pods.get(id) === "missing");

  const columns: TableColumnsType<Load> = [
    {
      key: "number",
      title: text("number"),
      render: (_, { id, number }) => <Link className="table-number-link" to={loadShowPath(id)}>{number}</Link>,
    },
    { key: "day", title: text("day"), render: (_, load) => instantDay(loadDay(load)) },
    {
      key: "route",
      title: text("route"),
      render: (_, load) =>
        t("customers.route", {
          from: placeName(load.originAddressCity) || t("loadList.noPlace"),
          to: placeName(load.destinationAddressCity) || t("loadList.noPlace"),
        }),
    },
    { key: "truck", title: text("truck"), render: (_, load) => load.assignedTruckNumber?.trim() || "—" },
    {
      key: "pod",
      title: text("pod"),
      render: (_, { id }) => {
        const pod = pods.get(id);
        if (pod === "found") return <StatusTag label={text("podFound")} tone="success" />;
        return pod === "missing" ? <StatusTag label={text("podMissing")} tone="warning" /> : "—";
      },
    },
    { align: "right", className: "tabular-nums", key: "fee", title: text("fee"), render: (_, load) => fee(load) ?? "—" },
    ...(drafts.size > 0
      ? [{
          key: "draft",
          render: (_: unknown, { id }: Load) => {
            const draft = drafts.get(id);
            return draft ? (
              <Link to={recordPath(routes.resources.invoices.show, draft.id)}>{text("hasDraft", { number: draft.number })}</Link>
            ) : null;
          },
        }]
      : []),
  ];

  const table = (
    <>
      {blocked.length > 0 ? (
        <Alert
          action={
            <LinkButton size="small" to={loadShowPath(blocked[0].id)}>
              {text("openBlocked", { number: blocked[0].number })}
            </LinkButton>
          }
          banner
          message={text("blocked", { numbers: blocked.map(({ number }) => number).join(", ") })}
          type="warning"
        />
      ) : null}
      <Table<Load>
        columns={columns}
        dataSource={shown}
        locale={{ emptyText: text(hasCustomer ? "empty" : "chooseCustomer") }}
        onRow={(load) => ({ onClick: () => (isSelectable(load) ? onSelect(load) : undefined) })}
        pagination={
          rows.length > PAGE_SIZE
            ? { current: page, onChange: setOpenPage, pageSize: PAGE_SIZE, showSizeChanger: false, total: rows.length }
            : false
        }
        rowKey="id"
        rowSelection={{
          getCheckboxProps: (load) =>
            ({ "aria-label": text("pick", { number: load.number }), disabled: !isSelectable(load) }) as CheckboxProps,
          onChange: (_, [load]) => onSelect(load),
          selectedRowKeys: selected ? [selected.id] : [],
          type: "radio",
        }}
        scroll={{ x: "max-content" }}
        size="middle"
      />
      {isPartial ? (
        <Typography.Paragraph className="table-card__note" type="secondary">{text("partial", { count: ACTIVITY_LIMIT })}</Typography.Paragraph>
      ) : null}
    </>
  );

  return (
    <Card
      className="table-card"
      extra={selected ? <Button onClick={() => onSelect(undefined)} size="small" type="link">{text("clear")}</Button> : null}
      style={{ marginBottom: 16 }}
      title={text("title")}
    >
      {isLoading ? <Skeleton active className="table-card__state" paragraph={{ rows: 3 }} title={false} /> : null}
      {!isLoading && error ? (
        <Alert
          action={<Button onClick={refetch} size="small">{t("actions.retry")}</Button>}
          className="table-card__state"
          message={apiErrorText(error, t, t("queryError.title"))}
          showIcon
          type="warning"
        />
      ) : null}
      {!isLoading && !error ? table : null}
    </Card>
  );
};
