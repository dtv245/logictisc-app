/** Ngăn xem một hóa đơn: số tiền, các khoản, những lần gửi và thu tiền. */
import { useCan } from "@refinedev/core";
import { Alert, Button, Descriptions, Flex, Skeleton, Timeline, Typography } from "antd";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { InvoiceStatusTags } from "@/components/invoices/InvoiceStatusTags";
import { AsyncStateView } from "@/components/ui/AsyncState";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { TagRows } from "@/components/ui/TagRows";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { loadShowPath, recordPath, recordPaymentPath, routes } from "@/constants/routes";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { useInvoiceLines, useInvoiceLoadNumber, useInvoicePayments } from "@/hooks/invoices/useInvoiceRecords";
import { useQuickViewParam } from "@/hooks/crud/useQuickViewParam";
import { useQuickViewRecord } from "@/hooks/crud/useQuickViewRecord";
import type { Invoice } from "@/types/invoices/invoice.types";
import type { Payment } from "@/types/payments/payments.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { resolveAsyncState } from "@/utils/http/asyncStateModel";
import { isLegacyDraftInvoice } from "@/utils/invoices/invoiceMutability";
import { invoiceKindLabel, isInvoiceCollectible, isInvoiceIssued, isInvoiceOverdue } from "@/utils/invoices/invoiceStatus";
import { paymentStep, summarizePayments } from "@/utils/payments/paymentStatus";
import { isStatus } from "@/utils/status/statusMatch";

interface SectionProps {
  children: ReactNode;
  records: { error: unknown; isLoading: boolean; refetch: () => void };
  title: string;
}

const Section = ({ children, records, title }: SectionProps) => {
  const { t } = useTranslation();
  const content = records.error ? (
    <Alert
      action={<Button onClick={records.refetch} size="small">{t("actions.retry")}</Button>}
      message={apiErrorText(records.error, t, t("queryError.title"))}
      showIcon
      type="warning"
    />
  ) : children;
  return (
    <section>
      <Typography.Title level={5}>{title}</Typography.Title>
      {records.isLoading ? <Skeleton active paragraph={{ rows: 2 }} title={false} /> : content}
    </section>
  );
};

const InvoiceLines = ({ invoice }: { invoice: Invoice }) => {
  const { t } = useTranslation();
  const { money } = useCustomerFormat();
  const lines = useInvoiceLines(invoice.id);
  return (
    <Section records={lines} title={t("invoices.lines.title")}>
      {lines.items?.length ? (
        <TagRows
          rows={lines.items.map(({ amountAmount, amountCurrency, description, id, quantity, taxAmount }) => ({
            key: id,
            main: quantity && quantity > 1 ? `${description} × ${quantity}` : description,
            sub: taxAmount > 0 ? t("invoices.lines.tax", { amount: money(taxAmount, amountCurrency) }) : null,
            tag: <span className="tabular-nums">{money(amountAmount, amountCurrency)}</span>,
          }))}
        />
      ) : (
        <Typography.Text type="secondary">{t("invoices.lines.empty")}</Typography.Text>
      )}
    </Section>
  );
};

const HISTORY_TEXT = { cancelled: "cancelled", pending: "pending", settled: "received" } as const;

const InvoiceHistory = ({ invoice, payments }: { invoice: Invoice; payments: ReturnType<typeof useInvoicePayments> }) => {
  const { t } = useTranslation();
  const { instantDay, money } = useCustomerFormat();

  const paymentItem = (payment: Payment) => {
    const step = paymentStep(payment);
    const reference = payment.referenceNumber?.trim();
    return {
      at: payment.recordedAt ?? "",
      key: payment.id,
      main: t(`invoices.history.${HISTORY_TEXT[step]}`, {
        amount: money(payment.amountAmount, payment.amountCurrency),
        date: instantDay(payment.recordedAt),
      }),
      sub: [
        reference && t("invoices.history.reference", { reference }),
        step === "pending" && t("invoices.history.waiting"),
      ].filter(Boolean).join(", "),
    };
  };
  const events = [
    ...(invoice.sentAt
      ? [{
          at: invoice.sentAt,
          key: "sent",
          main: t("invoices.history.sent", { date: instantDay(invoice.sentAt) }),
          sub: invoice.sentToEmail?.trim() ?? "",
        }]
      : []),
    ...payments.items.map(paymentItem),
  ].sort((left, right) => Date.parse(left.at) - Date.parse(right.at));

  return (
    <Section records={payments} title={t("invoices.history.title")}>
      {events.length > 0 ? (
        <Timeline items={events.map(({ key, main, sub }) => ({ children: <TwoLineCell main={main} sub={sub} />, key }))} />
      ) : (
        <Typography.Text type="secondary">{t("invoices.history.empty")}</Typography.Text>
      )}
    </Section>
  );
};

const InvoiceInfo = ({ invoice, payments }: { invoice: Invoice; payments: ReturnType<typeof useInvoicePayments> }) => {
  const { t } = useTranslation();
  const { date, money } = useCustomerFormat();
  const { viewLink } = useQuickViewParam();
  const load = useInvoiceLoadNumber(invoice);
  const currency = invoice.totalCurrency || "VND";
  const moneyOf = (value?: number | null) => (value == null ? "—" : money(value, currency));

  // Nháp thì chưa thu được đồng nào; người không xem được phiếu thu thì không ghi số tiền đã thu.
  const showsPayments = isInvoiceIssued(invoice) && payments.canList && !payments.isLoading && !payments.error;
  const { collected, outstanding, pending } = summarizePayments(invoice, payments.items);
  const isOverdue = isInvoiceOverdue(invoice, dayjs().format("YYYY-MM-DD"));

  const rows: [key: string, value: ReactNode][] = [
    ["customer", invoice.customerName?.trim() || "—"],
    ["type", invoiceKindLabel(invoice, t)],
    ["load", invoice.loadId && load.canShow && load.number && <Link to={loadShowPath(invoice.loadId)}>{load.number}</Link>],
    ["parent", invoice.parentInvoiceId && <Link {...viewLink(invoice.parentInvoiceId)}>{t("invoices.openParent")}</Link>],
    ["dueDate", invoice.dueDate ? date(invoice.dueDate) : t("invoices.noDueDate")],
    ["sentTo", invoice.sentToEmail?.trim() || t("invoices.notSent")],
    ["subtotal", moneyOf(invoice.subtotalAmount)],
    ["tax", moneyOf(invoice.taxTotalAmount)],
    ["total", moneyOf(invoice.totalAmount)],
    ["collected", showsPayments && moneyOf(collected)],
    ["pending", showsPayments && pending > 0 && moneyOf(pending)],
    [
      "outstanding",
      showsPayments && (
        <Typography.Text strong type={isOverdue && outstanding > 0 ? "danger" : undefined}>{moneyOf(outstanding)}</Typography.Text>
      ),
    ],
    ["notes", invoice.notes?.trim()],
  ];

  return (
    <Descriptions
      className="resource-detail-view"
      column={1}
      items={rows
        .filter(([, children]) => children)
        .map(([key, children]) => ({ children, key, label: t(`invoices.info.${key}`) }))}
      size="small"
    />
  );
};

const Content = ({ invoice }: { invoice: Invoice }) => {
  const { t } = useTranslation();
  const payments = useInvoicePayments(invoice.id);
  const isRatedDraft = isStatus(invoice.status, "DRAFT") && !isLegacyDraftInvoice(invoice);
  return (
    <Flex gap={24} vertical>
      {isRatedDraft ? <Alert message={t("invoices.ratedDraft")} showIcon type="info" /> : null}
      <InvoiceInfo invoice={invoice} payments={payments} />
      <InvoiceLines invoice={invoice} />
      {payments.canList ? <InvoiceHistory invoice={invoice} payments={payments} /> : null}
    </Flex>
  );
};

const InvoiceActions = ({ invoice }: { invoice: Invoice }) => {
  const { t } = useTranslation();
  const canEdit = useCan({ action: "edit", resource: "invoices" }).data?.can === true && getResourceCapabilities("invoices").edit;
  const canRecord = useCan({ action: "create", resource: "payments" }).data?.can === true && getResourceCapabilities("payments").create;
  const load = useInvoiceLoadNumber(invoice);
  if (isLegacyDraftInvoice(invoice)) {
    return canEdit ? (
      <LinkButton to={recordPath(routes.resources.invoices.edit, invoice.id)} type="primary">{t("invoices.actions.continue")}</LinkButton>
    ) : null;
  }
  const collectible = canRecord && isInvoiceCollectible(invoice);
  return (
    <>
      {invoice.loadId && load.canShow ? (
        <LinkButton to={loadShowPath(invoice.loadId)} type={collectible ? "default" : "primary"}>{t("invoices.actions.openLoad")}</LinkButton>
      ) : null}
      {collectible ? (
        <LinkButton to={recordPaymentPath(invoice.id)} type="primary">{t("invoices.actions.record")}</LinkButton>
      ) : null}
    </>
  );
};

interface InvoiceQuickViewProps {
  /** Hóa đơn đang xem; bỏ trống là ngăn đóng. */
  id?: string;
  onClose: () => void;
}

export const InvoiceQuickView = ({ id, onClose }: InvoiceQuickViewProps) => {
  const { t } = useTranslation();
  const { isForbidden, query, record: invoice } = useQuickViewRecord<Invoice>("invoices", id);

  return (
    <QuickViewDrawer
      footer={invoice ? <InvoiceActions invoice={invoice} /> : null}
      onClose={onClose}
      open={Boolean(id)}
      tag={invoice ? <InvoiceStatusTags invoice={invoice} /> : null}
      title={invoice ? t("invoices.title", { number: invoice.number }) : t("invoices.untitled")}
    >
      {isForbidden ? (
        <ForbiddenState />
      ) : (
        <AsyncStateView
          errorDescription={query.error ? apiErrorText(query.error, t, t("crud.loadError")) : undefined}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
          state={resolveAsyncState<Invoice>({
            data: invoice,
            error: query.error,
            isEmpty: () => false,
            isLoading: query.isLoading,
          })}
        >
          {(loaded) => <Content invoice={loaded} />}
        </AsyncStateView>
      )}
    </QuickViewDrawer>
  );
};
