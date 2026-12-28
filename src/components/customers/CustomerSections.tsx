/** Các phần thông tin của một khách, dùng chung cho ngăn xem nhanh và trang khách. */
import { Alert, Descriptions, type DescriptionsProps } from "antd";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { StatusTag } from "@/components/ui/StatusTag";
import { routes } from "@/constants/routes";
import type { CustomerActivity } from "@/hooks/customers/useCustomerActivity";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import type { Customer } from "@/types/customers/customer.types";
import { customerAddress, customerStatusLabel } from "@/utils/customers/customerDisplay";
import { displayValue } from "@/utils/formatters/display";
import { telHref } from "@/utils/formatters/phone";
import { isInvoiceOverdue } from "@/utils/invoices/invoiceStatus";
import { listFilterUrl } from "@/utils/crud/listFilterUrl";
import { statusTone } from "@/utils/status/statusTone";

type SectionProps = Pick<DescriptionsProps, "title"> & { rows: [key: string, value: ReactNode][] };

const Section = ({ rows, title }: SectionProps) => {
  const { t } = useTranslation();
  return (
    <Descriptions
      className="resource-detail-view"
      column={1}
      items={rows.map(([key, children]) => ({ children, key, label: t(`customers.info.${key}`) }))}
      size="small"
      title={title}
    />
  );
};

interface CustomerSectionProps {
  customer: Customer;
  /** Tên phần; bỏ trống khi phần nằm trong thẻ đã có tên. */
  title?: string;
}

const phoneLink = (value?: string | null) => {
  const phone = value?.trim();
  return phone ? <a href={telHref(phone)}>{phone}</a> : "—";
};

const emailLink = (value?: string | null) => {
  const email = value?.trim();
  return email ? <a href={`mailto:${email}`}>{email}</a> : "—";
};

export const CustomerInfo = ({ customer, title }: CustomerSectionProps) => {
  const { t } = useTranslation();
  return (
    <Section
      rows={[
        ["code", displayValue(customer.code)],
        [
          "status",
          <StatusTag key="status" label={customerStatusLabel(customer.status, t)} tone={statusTone(customer.status)} />,
        ],
        ["taxId", displayValue(customer.taxId)],
        ["address", displayValue(customerAddress(customer))],
        ["phone", phoneLink(customer.phone)],
        ["email", emailLink(customer.email)],
        ["notes", displayValue(customer.notes)],
      ]}
      title={title}
    />
  );
};

export const CustomerContact = ({ customer, title }: CustomerSectionProps) => (
  <Section
    rows={[
      ["contactName", displayValue(customer.contactName)],
      ["contactPhone", phoneLink(customer.contactPhone)],
    ]}
    title={title}
  />
);

export const CustomerBilling = ({ customer, title }: CustomerSectionProps) => {
  const { t } = useTranslation();
  const { paymentTermsDays: days } = customer;
  return (
    <Section
      rows={[
        ["terms", days == null ? t("customers.noTerms") : t("customers.days", { count: days })],
        ["currency", displayValue(customer.defaultCurrency)],
        ["vat", t(customer.isVatExempt ? "customers.vatExempt" : "customers.vatNormal")],
      ]}
      title={title}
    />
  );
};

/** Hóa đơn đã quá hạn trả: nhắc trước khi nhận thêm đơn của khách này. */
export const CustomerOverdueAlert = ({ activity, customer }: { activity: CustomerActivity; customer: Customer }) => {
  const { t } = useTranslation();
  const { date } = useCustomerFormat();
  const today = dayjs().format("YYYY-MM-DD");
  const overdue = activity.invoices.items
    .filter((invoice) => isInvoiceOverdue(invoice, today))
    .map(({ dueDate }) => String(dueDate))
    .sort();
  if (overdue.length === 0) return null;
  return (
    <Alert
      action={
        <Link to={listFilterUrl(routes.resources.invoices.list, "customerId", customer.id)}>{t("customers.overdue.open")}</Link>
      }
      className="action-alert"
      message={t("customers.overdue.title", { count: overdue.length, date: date(overdue[0]) })}
      showIcon
      type="warning"
    />
  );
};
