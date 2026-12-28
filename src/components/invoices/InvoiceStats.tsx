/** Bốn ô số đầu màn Hóa đơn. Ô tiền nợ chỉ hiện với người được xem báo cáo tài chính. */
import { useTranslation } from "react-i18next";

import { StatCards, type Stat } from "@/components/ui/StatCards";
import { routes } from "@/constants/routes";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { useDraftInvoiceCount, useReceivablesAging } from "@/hooks/invoices/useInvoiceStats";
import { metricValue, REPORT_CURRENCY } from "@/utils/dashboard/reports";
import { listFilterUrl } from "@/utils/crud/listFilterUrl";

export const InvoiceStats = () => {
  const { t } = useTranslation();
  const { money } = useCustomerFormat();
  const aging = useReceivablesAging();
  const drafts = useDraftInvoiceCount();
  const text = (key: string, count?: number) => t(`invoices.stats.${key}`, { count });

  const { report } = aging;
  const fromReport = { hasError: Boolean(aging.error), isLoading: aging.isLoading, onRetry: aging.refetch };
  const moneyOf = (value: number | null) => (value === null ? null : money(value, REPORT_CURRENCY));
  const overdue = metricValue(report?.overdueTotal);
  const withoutDueDate = report?.invoicesWithoutDueDate ?? 0;

  const items: Stat[] = [
    ...(aging.canView
      ? [
          {
            ...fromReport,
            key: "outstanding",
            label: text("outstanding"),
            sub: text("outstandingSub", report?.invoiceCount ?? 0),
            value: moneyOf(metricValue(report?.outstandingTotal)),
          },
          {
            ...fromReport,
            key: "overdue",
            label: text("overdue"),
            tone: overdue ? ("error" as const) : undefined,
            value: moneyOf(overdue),
          },
        ]
      : []),
    {
      hasError: Boolean(drafts.error),
      isLoading: drafts.isLoading,
      key: "drafts",
      label: text("drafts"),
      onRetry: drafts.refetch,
      to: listFilterUrl(routes.resources.invoices.list, "status", "DRAFT"),
      value: text("count", drafts.count),
    },
    ...(aging.canView
      ? [{
          ...fromReport,
          key: "noDueDate",
          label: text("noDueDate"),
          tone: withoutDueDate > 0 ? ("warning" as const) : undefined,
          value: text("count", withoutDueDate),
        }]
      : []),
  ];

  return <StatCards items={items} />;
};
