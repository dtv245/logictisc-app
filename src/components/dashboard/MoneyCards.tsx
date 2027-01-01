/** Tiền tháng này đi đâu và về từ ai: chi phí theo loại, doanh thu theo khách, công nợ theo tuổi nợ. */
import { Descriptions, theme, Typography } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { BarList } from "@/components/dashboard/BarList";
import { OverviewCard } from "@/components/dashboard/OverviewCard";
import { routes } from "@/constants/routes";
import type { BusinessReports } from "@/hooks/dashboard/useBusinessReports";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import { customerShares, metricValue } from "@/utils/dashboard/reports";
import { chartColors, statusColors } from "@/utils/status/statusPalette";

const SHOWN_CUSTOMERS = 5;
const SHOWN_CATEGORIES = 6;
/** Phần hẹp hơn mức này không đủ chỗ ghi phần trăm. */
const LABELLED_PERCENT = 12;

const useMillionTotal = () => {
  const { t } = useTranslation();
  const { millions } = useOverviewFormat();
  return (amount: number | null) =>
    amount ? (
      <Typography.Text type="secondary">{t("overview.business.millionValue", { value: millions(amount) })}</Typography.Text>
    ) : null;
};

export const CostCard = ({ report }: { report: BusinessReports["costs"] }) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const { millions } = useOverviewFormat();
  const totalText = useMillionTotal();
  const total = metricValue(report.data?.totalCost);

  const rows = (report.data?.categories ?? [])
    .flatMap(({ category, currentTotal }) => {
      const value = metricValue(currentTotal);
      const id = category ?? "OTHER";
      return value && total
        ? [{
            id,
            label: t(`overview.business.categories.${id.toUpperCase()}`, { defaultValue: id }),
            percent: Math.round((value / total) * 100),
            text: millions(value),
            value,
          }]
        : [];
    })
    .sort((left, right) => right.value - left.value)
    .slice(0, SHOWN_CATEGORIES);

  return (
    <OverviewCard
      empty={t("overview.business.costEmpty")}
      extra={totalText(total)}
      isEmpty={rows.length === 0}
      state={report}
      title={t("overview.business.costTitle")}
    >
      <BarList color={chartColors(token)[0]} rows={rows} />
    </OverviewCard>
  );
};

export const CustomerCard = ({ report }: { report: BusinessReports["customers"] }) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const { millions } = useOverviewFormat();
  const totalText = useMillionTotal();
  const rows = customerShares(report.data, SHOWN_CUSTOMERS)
    .map((row) => ({ ...row, label: row.name ?? t("overview.business.customerOther"), text: millions(row.value) }));

  return (
    <OverviewCard
      empty={t("overview.business.customerEmpty")}
      extra={totalText(metricValue(report.data?.totalRevenue))}
      isEmpty={rows.length === 0}
      state={report}
      title={t("overview.business.customerTitle")}
    >
      <BarList color={chartColors(token)[0]} rows={rows} />
    </OverviewCard>
  );
};

export const ReceivablesCard = ({ report }: { report: BusinessReports["aging"] }) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const { money, number } = useOverviewFormat();
  const outstanding = metricValue(report.data?.outstandingTotal) ?? 0;
  const dso = metricValue(report.data?.dsoDays);

  // Trong hạn là xanh, quá hạn là đỏ, không có hạn trả là xám; không chia đỏ thành nhiều sắc độ khó phân biệt.
  const colorOf = (id: string) => {
    if (id === "current") return statusColors("processing", token).text;
    return id === "noDueDate" ? token.colorTextTertiary : statusColors("error", token).text;
  };
  const buckets = (report.data?.buckets ?? []).flatMap(({ amount, id }) => {
    const value = metricValue(amount) ?? 0;
    // Dòng "không có hạn trả" chỉ hiện khi thật sự có, còn các mốc tuổi nợ luôn hiện đủ.
    return id && (value > 0 || id !== "noDueDate") ? [{ color: colorOf(id), id, value }] : [];
  });
  const segments = buckets
    .filter(({ value }) => value > 0)
    .map((bucket) => ({ ...bucket, percent: Math.round((bucket.value / outstanding) * 100) }));

  return (
    <OverviewCard
      empty={t("overview.business.agingEmpty")}
      extra={<Link to={routes.resources.payments.list}>{t("overview.business.payments")}</Link>}
      isEmpty={outstanding <= 0}
      state={report}
      title={t("overview.business.agingTitle")}
    >
      <div aria-hidden="true" className="overview-segments">
        {segments.map(({ color, id, percent, value }) => (
          <span key={id} style={{ background: color, color: token.colorBgContainer, flexGrow: value }}>
            {percent >= LABELLED_PERCENT ? `${percent}%` : null}
          </span>
        ))}
      </div>
      <ul className="overview-aging">
        {buckets.map(({ color, id, value }) => (
          <li key={id}>
            <span>
              {value > 0 ? <span aria-hidden="true" className="overview-aging__dot" style={{ background: color }} /> : null}
              {t(`overview.business.aging.${id}`, { defaultValue: id })}
            </span>
            {value > 0 ? <strong>{money(value)}</strong> : <Typography.Text type="secondary">{money(0)}</Typography.Text>}
          </li>
        ))}
      </ul>
      {dso === null ? null : (
        <Descriptions
          column={1}
          items={[{
            children: t("overview.business.dsoValue", { days: number(dso) }),
            key: "dso",
            label: t("overview.business.dso"),
          }]}
          size="small"
        />
      )}
    </OverviewCard>
  );
};
