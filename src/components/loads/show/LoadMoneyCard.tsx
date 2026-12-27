/** Tiền của đơn, đúng số backend trả về; phần chi tiết (chi phí, phụ phí, hóa đơn) mở trong ngăn. */
import { Alert, Button, Card, Descriptions, Flex, Skeleton, Typography } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useLoadFinancialSummary } from "@/hooks/loads/useLoadFinancialSummary";
import type { ProfitabilityMetricDto } from "@/types/profitability/profitability.dto";
import type { Load } from "@/types/loads/load.types";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { formatMoney } from "@/utils/formatters/money";

interface LoadMoneyCardProps {
  load: Load;
  /** Bỏ trống khi người dùng không được xem phần tài chính nào. */
  onOpenDetails?: () => void;
}

const metricValue = (metric?: ProfitabilityMetricDto | null) =>
  metric && ["AVAILABLE", "PARTIAL"].includes(metric.availability) ? metric.value : null;

export function LoadMoneyCard({ load, onOpenDetails }: LoadMoneyCardProps) {
  const { i18n, t } = useTranslation();
  const { canView, query, report } = useLoadFinancialSummary(load.id);
  const money = (value: number | string | null | undefined, currency?: string | null) =>
    value == null ? "—" : formatMoney(value, { currency: currency || "VND", locale: toIntlLocale(i18n.language) });

  const profit = metricValue(report?.allocatedProfitMetric) ?? metricValue(report?.contributionMarginMetric);
  const rows: [string, ReactNode][] = [
    ["fee", money(load.deliveryCostAmount, load.deliveryCostCurrency)],
    ...(report
      ? ([
          ["invoiced", money(report.actualRevenue, report.currency)],
          ["cost", money(report.actualCost, report.currency)],
          [
            "profit",
            profit == null ? (
              "—"
            ) : (
              <Typography.Text key="profit" strong type={Number(profit) < 0 ? "danger" : "success"}>
                {money(profit, report.currency)}
              </Typography.Text>
            ),
          ],
        ] satisfies [string, ReactNode][])
      : []),
  ];

  return (
    <Card title={t("loadDetail.money.title")}>
      <Flex gap={16} vertical>
        <Descriptions
          column={1}
          data-testid="load-money"
          items={rows.map(([key, children]) => ({ key, label: t(`loadDetail.money.${key}`), children }))}
          size="small"
        />
        {canView && query.isLoading ? <Skeleton active paragraph={{ rows: 2 }} title={false} /> : null}
        {query.isError ? (
          <Alert
            action={<Button onClick={() => void query.refetch()} size="small">{t("actions.retry")}</Button>}
            message={t("loadDetail.money.error")}
            showIcon
            type="warning"
          />
        ) : null}
        {onOpenDetails ? (
          <div>
            <Button data-testid="load-open-finance" onClick={onOpenDetails}>{t("loadDetail.money.details")}</Button>
          </div>
        ) : null}
      </Flex>
    </Card>
  );
}
