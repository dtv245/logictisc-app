/** Bốn ô số cần biết trước khi gọi khách. Ô nào người dùng không được xem thì không hiện. */
import { useTranslation } from "react-i18next";

import { StatCards, type Stat } from "@/components/ui/StatCards";
import { ACTIVITY_LIMIT, type CustomerActivity } from "@/hooks/customers/useCustomerActivity";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";

export const CustomerStats = ({ activity }: { activity: CustomerActivity }) => {
  const { t } = useTranslation();
  const { money, number } = useCustomerFormat();
  const { balance, currency, invoices, loads, summary, uninvoiced } = activity;
  const text = (key: string, values?: Record<string, number | string>) => t(`customers.stats.${key}`, values);
  /** Khách có nhiều đơn hơn một trang thì nói rõ số tính trên phần nào. */
  const partial = loads.total > ACTIVITY_LIMIT ? text("partial", { count: ACTIVITY_LIMIT }) : undefined;
  const fromLoads = { hasError: Boolean(loads.error), isLoading: loads.isLoading, onRetry: loads.refetch };
  const owed = balance.report?.openBalance;

  const items: Stat[] = [
    ...(loads.canList
      ? [{
          ...fromLoads,
          key: "month",
          label: text("month"),
          sub: partial ?? text("running", { count: summary.running.length }),
          value: text("loads", { count: summary.month.length }),
        }]
      : []),
    ...(loads.canList && invoices.canList
      ? [{
          hasError: Boolean(loads.error ?? invoices.error),
          isLoading: loads.isLoading || invoices.isLoading,
          key: "uninvoiced",
          label: text("uninvoiced"),
          onRetry: () => {
            loads.refetch();
            invoices.refetch();
          },
          sub: partial ?? text("loads", { count: uninvoiced.count }),
          value: money(uninvoiced.amount, currency),
        }]
      : []),
    ...(balance.canView
      ? [{
          hasError: Boolean(balance.error),
          isLoading: balance.isLoading,
          key: "owed",
          label: text("owed"),
          onRetry: balance.refetch,
          sub: text("invoices", { count: number(balance.report?.invoiceCount ?? 0) }),
          value: owed == null ? null : money(owed, currency),
        }]
      : []),
    ...(loads.canList
      ? [{
          ...fromLoads,
          key: "onTime",
          label: text("onTime"),
          sub: summary.onTime === null ? text("noDelivery") : partial,
          value: summary.onTime === null ? null : `${summary.onTime}%`,
        }]
      : []),
  ];

  return <StatCards items={items} />;
};
