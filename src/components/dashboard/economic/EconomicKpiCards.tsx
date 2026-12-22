import React from "react";
import { Tooltip } from "antd";
import { useTranslation } from "react-i18next";
import { ArrowDownRight, ArrowUpRight, CheckCircle2, CircleHelp, DollarSign, TrendingUp, Truck } from "lucide-react";

import type { EconomicBlockState } from "@/hooks/dashboard/useEconomicOverview";
import type { EconomicPeriodPreset } from "@/hooks/dashboard/useEconomicOverview";
import type { EconomicSummary } from "@/utils/dashboard/economicOverview";
import { formatVndShort } from "@/utils/dashboard/vndFormat";

export interface LiveLoadCounts {
  total: number | null;
  delivered: number | null;
  inTransit: number | null;
  other: number | null;
  /** True when only part of the load collection was fetched; the counts cover that sample. */
  truncated?: boolean;
  /** Load total reported by the server, shown beside a truncated sample. */
  serverTotal?: number | null;
}

interface EconomicKpiCardsProps {
  summary: EconomicSummary;
  financial: EconomicBlockState;
  otd: EconomicBlockState;
  loads: LiveLoadCounts;
  periodPreset: EconomicPeriodPreset;
}

const NOT_AVAILABLE = "—";

const blockText = (state: EconomicBlockState): string | null => {
  if (state.isLoading) return "Đang tải…";
  if (state.isForbidden) return "Không có quyền xem";
  if (state.error) return "Không tải được";
  return null;
};

const GrowthBadge: React.FC<{ value: number | null }> = ({ value }) => {
  if (value === null) {
    return <span className="ops-econ-kpi-card__badge ops-econ-kpi-card__badge--neutral">Chưa có kỳ so sánh</span>;
  }
  const up = value >= 0;
  return (
    <span className={`ops-econ-kpi-card__badge ops-econ-kpi-card__badge--${up ? "up" : "neutral"}`}>
      {up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />} {up ? "+" : ""}
      {value}%
    </span>
  );
};

export const EconomicKpiCards: React.FC<EconomicKpiCardsProps> = ({ summary, financial, otd, loads, periodPreset }) => {
  const { t } = useTranslation();
  const financialStatus = blockText(financial);
  const otdStatus = blockText(otd);

  return (
    <div className="ops-economic-section__kpis">
      <div className="ops-econ-kpi-card">
        <div className="ops-econ-kpi-card__top">
          <span className="ops-econ-kpi-card__label">Tổng Doanh thu ({periodPreset === "30d" ? "30 ngày" : periodPreset === "3m" ? "3 tháng" : periodPreset === "ytd" ? "Năm nay" : "6 tháng"})</span>
          <div className="ops-econ-kpi-card__icon ops-econ-kpi-card__icon--revenue">
            <DollarSign size={18} />
          </div>
        </div>
        <div className="ops-econ-kpi-card__value">{financialStatus ?? formatVndShort(summary.totalRevenue)}</div>
        <div className="ops-econ-kpi-card__footer">
          {financialStatus ? null : <GrowthBadge value={summary.growthRate} />}
          <span>Tháng hoàn chỉnh gần nhất so với tháng trước</span>
        </div>
      </div>

      <div className="ops-econ-kpi-card">
        <div className="ops-econ-kpi-card__top">
          <span className="ops-econ-kpi-card__label">Lợi nhuận ròng (Net Profit)</span>
          <div className="ops-econ-kpi-card__icon ops-econ-kpi-card__icon--profit">
            <TrendingUp size={18} />
          </div>
        </div>
        <div className="ops-econ-kpi-card__value">
          {financialStatus ?? (summary.netProfit === null ? NOT_AVAILABLE : formatVndShort(summary.netProfit))}
        </div>
        <div className="ops-econ-kpi-card__footer">
          {summary.marginPercent === null ? (
            <span>{financialStatus ? "" : "Chưa đủ dữ liệu chi phí vận hành"}</span>
          ) : (
            <span className="ops-econ-kpi-card__badge ops-econ-kpi-card__badge--up">Biên {summary.marginPercent}%</span>
          )}
        </div>
      </div>

      <div className="ops-econ-kpi-card ops-econ-kpi-card--loads">
        <div className="ops-econ-kpi-card__top">
          <span className="ops-econ-kpi-card__label">Tổng Lô hàng</span>
          <div className="ops-econ-kpi-card__icon ops-econ-kpi-card__icon--trips">
            <Truck size={18} />
          </div>
        </div>
        <div className="ops-econ-kpi-card__value">{loads.total ?? NOT_AVAILABLE} lô</div>
        <div className="ops-econ-kpi-card__footer">
          <span className="ops-econ-kpi-card__badge ops-econ-kpi-card__badge--neutral">
            {loads.delivered ?? NOT_AVAILABLE} đã giao
          </span>
          <span className="ops-econ-kpi-card__accent">{loads.inTransit ?? NOT_AVAILABLE} đang vận chuyển</span>
          <span>{loads.other ?? NOT_AVAILABLE} chờ điều phối/khác</span>
        </div>
        {loads.truncated && loads.total !== null && typeof loads.serverTotal === "number" ? (
          <p className="ops-kpi-scope" data-testid="economic-loads-scope">
            {t("dashboard.opsView.kpi.loadScopeTruncated", { shown: loads.total, total: loads.serverTotal })}
          </p>
        ) : null}
      </div>

      <div className="ops-econ-kpi-card">
        <div className="ops-econ-kpi-card__top">
          <span className="ops-econ-kpi-card__label">Giao đúng hạn (OTD)
            <Tooltip title="Mẫu số gồm các lô đã hoàn thành có thiết lập SLA/ETA trong kỳ; lô không có hạn giao không được tính.">
              <span className="ops-econ-kpi-card__help" aria-label="Giải thích mẫu số OTD" role="img"><CircleHelp size={14} /></span>
            </Tooltip>
          </span>
          <div className="ops-econ-kpi-card__icon ops-econ-kpi-card__icon--otd">
            <CheckCircle2 size={18} />
          </div>
        </div>
        <div className="ops-econ-kpi-card__value">
          {otdStatus ?? (summary.otdPercent === null ? NOT_AVAILABLE : `${summary.otdPercent}% OTD`)}
        </div>
        <div className="ops-econ-kpi-card__footer">
          <span>
            {otdStatus ? "" : `${summary.onTimeLoads}/${summary.eligibleLoads} lô đúng hạn`}
          </span>
        </div>
      </div>
    </div>
  );
};
