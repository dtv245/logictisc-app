/** Đơn trong tháng, hóa đơn và nơi hay lấy, giao của một khách. */
import { Alert, Button, Card, Skeleton, Table, type TableColumnsType } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { StatusTag } from "@/components/ui/StatusTag";
import { TagRows } from "@/components/ui/TagRows";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { loadShowPath, recordPath, routes } from "@/constants/routes";
import type { CustomerActivity } from "@/hooks/customers/useCustomerActivity";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { Invoice } from "@/types/invoices/invoice.types";
import type { Load } from "@/types/loads/load.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { loadDay } from "@/utils/customers/customerActivity";
import { displayValue } from "@/utils/formatters/display";
import { invoiceStatusLabel } from "@/utils/invoices/invoiceStatus";
import { listFilterUrl } from "@/utils/crud/listFilterUrl";
import { placeName } from "@/utils/loads/loadListRow";
import { loadStatusLabel } from "@/utils/loads/loadStatusLabel";
import { statusTone } from "@/utils/status/statusTone";

/** Số dòng trong mỗi bảng; xem hết thì sang danh sách. */
const SHOWN = 5;

interface ActivityCardProps {
  activity: CustomerActivity;
  customerId: string;
}

interface AreaProps {
  children: ReactNode;
  records: Pick<CustomerActivity["loads"], "error" | "isLoading" | "refetch">;
}

const Area = ({ children, records }: AreaProps) => {
  const { t } = useTranslation();
  if (records.isLoading) return <Skeleton active className="table-card__state" paragraph={{ rows: 3 }} title={false} />;
  if (records.error) {
    return (
      <Alert
        action={<Button onClick={records.refetch} size="small">{t("actions.retry")}</Button>}
        className="table-card__state"
        message={apiErrorText(records.error, t, t("queryError.title"))}
        showIcon
        type="warning"
      />
    );
  }
  return <>{children}</>;
};

export const CustomerLoadsCard = ({ activity: { loads, summary }, customerId }: ActivityCardProps) => {
  const { t } = useTranslation();
  const { instantDay } = useCustomerFormat();
  const { fee } = useLoadFormat();
  const title = (key: string) => t(`customers.loads.${key}`);

  const columns: TableColumnsType<Load> = [
    {
      key: "number",
      title: title("number"),
      render: (_, load) => <Link className="table-number-link" to={loadShowPath(load.id)}>{load.number}</Link>,
    },
    {
      key: "route",
      title: title("route"),
      render: (_, load) =>
        t("customers.route", {
          from: placeName(load.originAddressCity) || t("loadList.noPlace"),
          to: placeName(load.destinationAddressCity) || t("loadList.noPlace"),
        }),
    },
    { key: "day", title: title("day"), render: (_, load) => instantDay(loadDay(load)) },
    { align: "right", className: "tabular-nums", key: "fee", title: title("fee"), render: (_, load) => fee(load) ?? "—" },
    {
      key: "status",
      title: title("status"),
      render: (_, { status }) => <StatusTag label={loadStatusLabel(status, t)} tone={statusTone(status, "loads")} />,
    },
  ];

  return (
    <Card
      className="table-card"
      extra={
        loads.total > 0 ? (
          <Link to={listFilterUrl(routes.resources.loads.list, "customerId", customerId)}>
            {t("customers.loads.all", { count: loads.total })}
          </Link>
        ) : null
      }
      title={t("customers.loads.title", { month: new Date().getMonth() + 1 })}
    >
      <Area records={loads}>
        <Table<Load>
          columns={columns}
          dataSource={summary.month.slice(0, SHOWN)}
          locale={{ emptyText: t("customers.loads.empty") }}
          pagination={false}
          rowKey="id"
          scroll={{ x: "max-content" }}
          size="middle"
        />
      </Area>
    </Card>
  );
};

export const CustomerInvoicesCard = ({ activity: { invoices }, customerId }: ActivityCardProps) => {
  const { t } = useTranslation();
  const { date, instantDay, money } = useCustomerFormat();
  const title = (key: string) => t(`customers.invoices.${key}`);

  const columns: TableColumnsType<Invoice> = [
    {
      key: "number",
      title: title("number"),
      render: (_, invoice) => (
        <Link className="table-number-link" to={recordPath(routes.resources.invoices.show, invoice.id)}>
          {displayValue(invoice.number)}
        </Link>
      ),
    },
    {
      key: "sent",
      title: title("sent"),
      render: (_, invoice) => (
        <TwoLineCell
          main={invoice.sentAt ? instantDay(invoice.sentAt) : t("customers.invoices.notSent")}
          sub={invoice.dueDate ? t("customers.invoices.due", { date: date(invoice.dueDate) }) : null}
        />
      ),
    },
    {
      align: "right",
      className: "tabular-nums",
      key: "total",
      title: title("total"),
      render: (_, { totalAmount, totalCurrency }) => (totalAmount == null ? "—" : money(totalAmount, totalCurrency || "VND")),
    },
    {
      key: "status",
      title: title("status"),
      render: (_, { status }) => (
        <StatusTag label={invoiceStatusLabel(status, t)} tone={statusTone(status, "invoices")} />
      ),
    },
  ];

  return (
    <Card
      className="table-card"
      extra={
        invoices.total > 0 ? (
          <Link to={listFilterUrl(routes.resources.invoices.list, "customerId", customerId)}>{t("customers.invoices.all")}</Link>
        ) : null
      }
      title={title("title")}
    >
      <Area records={invoices}>
        <Table<Invoice>
          columns={columns}
          dataSource={invoices.items.slice(0, SHOWN)}
          locale={{ emptyText: t("customers.invoices.empty") }}
          pagination={false}
          rowKey="id"
          scroll={{ x: "max-content" }}
          size="middle"
        />
      </Area>
    </Card>
  );
};

/** Nơi hay dùng lấy từ địa chỉ của các đơn gần nhất. */
export const CustomerPlacesCard = ({ activity: { summary } }: Pick<ActivityCardProps, "activity">) => {
  const { t } = useTranslation();
  if (summary.places.length === 0) return null;
  const usesOf = (pickups: number, deliveries: number) => {
    if (pickups > 0 && deliveries > 0) return t("customers.places.both", { deliveries, pickups });
    return pickups > 0 ? t("customers.places.pickups", { count: pickups }) : t("customers.places.deliveries", { count: deliveries });
  };
  return (
    <Card title={t("customers.places.title")}>
      <TagRows
        rows={summary.places.map(({ city, deliveries, name, pickups }) => ({
          key: `${name}|${city}`,
          main: city ? `${name}, ${city}` : name,
          sub: usesOf(pickups, deliveries),
        }))}
      />
    </Card>
  );
};
