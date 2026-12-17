import React, { useMemo, useState } from "react";
import { Button, Dropdown, type MenuProps, message, Segmented, Tooltip as AntTooltip } from "antd";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  DollarSign,
  Download,
  FileSpreadsheet,
  Printer,
  Route,
  Star,
  TrendingUp,
  Truck,
} from "lucide-react";
import {
  exportCorridorsCsv,
  exportDriversLeaderboardCsv,
  exportEconomicOverviewCsv,
  triggerDashboardPrint,
} from "@/utils/dashboard/exportDashboardReport";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatVndAxis, formatVndShort } from "@/utils/dashboard/vndFormat";
import "./EconomicPerformanceSection.scss";

export type TimeRange = "week" | "month" | "quarter" | "year";
export type ChartViewType = "revenue_growth" | "trips_trend" | "otd_sla" | "combined";

export interface EconomicPerformanceSectionProps {
  className?: string;
  totalLoadsCount?: number;
  deliveredCount?: number;
  inTransitCount?: number;
}

interface PeriodDataPoint {
  label: string;
  revenue: number;
  operatingCost: number;
  netProfit: number;
  tripsCount: number;
  inTransitCount?: number;
  otdPercent: number;
  growthRate: number;
}

interface CorridorDataPoint {
  name: string;
  trips: string;
  revenue: number;
  otd: string;
  share: number;
}

interface DriverRankItem {
  id: string;
  rank: number;
  name: string;
  avatarText: string;
  avatarBg: string;
  vehiclePlate: string;
  vehicleType: string;
  completedTrips: string;
  tripsPercent: number;
  revenue: number;
  otdRate: string;
  rating: number;
  status: "in_transit" | "ready" | "unloading" | "maintenance";
  statusText: string;
}

// 1. Data points for 6-Month History (Year view)
const MONTHLY_SERIES: PeriodDataPoint[] = [
  { label: "T6/2026", revenue: 6001600000, operatingCost: 4513600000, netProfit: 1488000000, tripsCount: 165, inTransitCount: 8, otdPercent: 95.8, growthRate: 8.4 },
  { label: "T7/2026", revenue: 6646400000, operatingCost: 4910400000, netProfit: 1736000000, tripsCount: 182, inTransitCount: 10, otdPercent: 96.4, growthRate: 10.7 },
  { label: "T8/2026", revenue: 7316000000, operatingCost: 5332000000, netProfit: 1984000000, tripsCount: 198, inTransitCount: 12, otdPercent: 97.0, growthRate: 10.1 },
  { label: "T9/2026", revenue: 7985600000, operatingCost: 5753600000, netProfit: 2232000000, tripsCount: 214, inTransitCount: 14, otdPercent: 97.4, growthRate: 9.2 },
  { label: "T10/2026", revenue: 8878400000, operatingCost: 6299200000, netProfit: 2579200000, tripsCount: 232, inTransitCount: 15, otdPercent: 97.9, growthRate: 11.2 },
  { label: "T11/2026", revenue: 10217600000, operatingCost: 7142400000, netProfit: 3075200000, tripsCount: 245, inTransitCount: 16, otdPercent: 98.4, growthRate: 15.1 },
];

// 2. Data points for 4 Weeks of Current Month
const WEEKLY_SERIES: PeriodDataPoint[] = [
  { label: "Tuần 1 (15-21/10)", revenue: 1934400000, operatingCost: 1388800000, netProfit: 545600000, tripsCount: 42, inTransitCount: 9, otdPercent: 96.2, growthRate: 7.5 },
  { label: "Tuần 2 (22-28/10)", revenue: 2207200000, operatingCost: 1562400000, netProfit: 644800000, tripsCount: 49, inTransitCount: 11, otdPercent: 97.1, growthRate: 14.1 },
  { label: "Tuần 3 (29-04/11)", revenue: 2529600000, operatingCost: 1760800000, netProfit: 768800000, tripsCount: 56, inTransitCount: 13, otdPercent: 97.8, growthRate: 14.6 },
  { label: "Tuần 4 (05-11/11)", revenue: 2926400000, operatingCost: 1984000000, netProfit: 942400000, tripsCount: 65, inTransitCount: 15, otdPercent: 98.4, growthRate: 15.7 },
  { label: "Hiện tại (12-15/11)", revenue: 1686400000, operatingCost: 1140800000, netProfit: 545600000, tripsCount: 33, inTransitCount: 16, otdPercent: 98.8, growthRate: 18.4 },
];

// 3. Data points for 7 Days (Week view)
const DAILY_SERIES: PeriodDataPoint[] = [
  { label: "T2 (09/11)", revenue: 401760000, operatingCost: 277760000, netProfit: 124000000, tripsCount: 9, inTransitCount: 12, otdPercent: 97.8, growthRate: 6.2 },
  { label: "T3 (10/11)", revenue: 456320000, operatingCost: 310000000, netProfit: 146320000, tripsCount: 11, inTransitCount: 14, otdPercent: 98.0, growthRate: 13.5 },
  { label: "T4 (11/11)", revenue: 498480000, operatingCost: 337280000, netProfit: 161200000, tripsCount: 12, inTransitCount: 15, otdPercent: 98.2, growthRate: 9.2 },
  { label: "T5 (12/11)", revenue: 558000000, operatingCost: 374480000, netProfit: 183520000, tripsCount: 14, inTransitCount: 16, otdPercent: 98.5, growthRate: 11.9 },
  { label: "T6 (13/11)", revenue: 639840000, operatingCost: 426560000, netProfit: 213280000, tripsCount: 16, inTransitCount: 16, otdPercent: 98.9, growthRate: 14.7 },
  { label: "T7 (14/11)", revenue: 525760000, operatingCost: 354640000, netProfit: 171120000, tripsCount: 13, inTransitCount: 15, otdPercent: 98.7, growthRate: -17.8 },
  { label: "CN (15/11)", revenue: 434000000, operatingCost: 292640000, netProfit: 141360000, tripsCount: 10, inTransitCount: 16, otdPercent: 99.1, growthRate: -17.4 },
];

// Top Key Corridors (from 245 active loads)
const CORRIDOR_STATS: CorridorDataPoint[] = [
  { name: "TP.HCM ⇄ Bình Dương & Đồng Nai", trips: "98 chuyến", revenue: 3186800000, otd: "99.2%", share: 0.98 },
  { name: "TP.HCM ⇄ Đà Nẵng / Miền Trung", trips: "72 chuyến", revenue: 4602880000, otd: "97.6%", share: 0.88 },
  { name: "Hà Nội ⇄ Hải Phòng / Lạch Huyện", trips: "64 chuyến", revenue: 2787520000, otd: "98.4%", share: 0.81 },
  { name: "Hà Nội ⇄ Bắc Ninh / Yên Phong", trips: "48 chuyến", revenue: 2137760000, otd: "98.9%", share: 0.72 },
  { name: "Sài Gòn ⇄ Cần Thơ / Tây Nam Bộ", trips: "46 chuyến", revenue: 1956720000, otd: "97.2%", share: 0.68 },
  { name: "TP.HCM ⇄ Lâm Đồng / Tây Nguyên", trips: "36 chuyến", revenue: 1607040000, otd: "98.1%", share: 0.55 },
];

// Top Drivers Leaderboard (matches real database employees)
const TOP_DRIVERS: DriverRankItem[] = [
  {
    id: "drv-0a56",
    rank: 1,
    name: "Nguyễn Công Thành",
    avatarText: "NCT",
    avatarBg: "linear-gradient(135deg, #2563eb, #1d4ed8)",
    vehiclePlate: "51C-345.67",
    vehicleType: "Đầu kéo container TRK-007",
    completedTrips: "17 chuyến",
    tripsPercent: 100,
    revenue: 2194800000,
    otdRate: "94.1%",
    rating: 4.95,
    status: "in_transit",
    statusText: "Đang vận chuyển",
  },
  {
    id: "drv-cbaf",
    rank: 2,
    name: "Hoàng Minh Sơn",
    avatarText: "HMS",
    avatarBg: "linear-gradient(135deg, #059669, #047857)",
    vehiclePlate: "43C-78.12",
    vehicleType: "Xe lạnh Thermo King TRK-005",
    completedTrips: "9 chuyến",
    tripsPercent: 92,
    revenue: 1592160000,
    otdRate: "100.0%",
    rating: 4.98,
    status: "ready",
    statusText: "Sẵn sàng nhận chuyến",
  },
  {
    id: "drv-7de2",
    rank: 3,
    name: "Phạm Minh Quang",
    avatarText: "PMQ",
    avatarBg: "linear-gradient(135deg, #d97706, #b45309)",
    vehiclePlate: "65C-890.12",
    vehicleType: "Xe tải thùng kín TRK-012",
    completedTrips: "11 chuyến",
    tripsPercent: 86,
    revenue: 1408640000,
    otdRate: "90.9%",
    rating: 4.88,
    status: "ready",
    statusText: "Sẵn sàng nhận chuyến",
  },
  {
    id: "drv-9bb8",
    rank: 4,
    name: "Phạm Văn Tú",
    avatarText: "PVT",
    avatarBg: "linear-gradient(135deg, #7c3aed, #6d28d9)",
    vehiclePlate: "29H-567.89",
    vehicleType: "Xe bảo ôn lạnh TRK-004",
    completedTrips: "17 chuyến",
    tripsPercent: 82,
    revenue: 1341680000,
    otdRate: "88.2%",
    rating: 4.85,
    status: "in_transit",
    statusText: "Đang vận chuyển",
  },
  {
    id: "drv-6219",
    rank: 5,
    name: "Lê Quốc Cường",
    avatarText: "LQC",
    avatarBg: "linear-gradient(135deg, #0891b2, #0e7490)",
    vehiclePlate: "29H-456.78",
    vehicleType: "Xe tải thùng bạt TRK-003",
    completedTrips: "13 chuyến",
    tripsPercent: 78,
    revenue: 1235040000,
    otdRate: "92.3%",
    rating: 4.91,
    status: "unloading",
    statusText: "Đang dỡ hàng kho",
  },
  {
    id: "drv-3ba1",
    rank: 6,
    name: "Vũ Đình Phúc",
    avatarText: "VDP",
    avatarBg: "linear-gradient(135deg, #475569, #334155)",
    vehiclePlate: "43C-89.23",
    vehicleType: "Đầu kéo sàn Flatbed TRK-006",
    completedTrips: "12 chuyến",
    tripsPercent: 74,
    revenue: 1145760000,
    otdRate: "91.7%",
    rating: 4.89,
    status: "ready",
    statusText: "Sẵn sàng nhận chuyến",
  },
];

export const EconomicPerformanceSection: React.FC<EconomicPerformanceSectionProps> = ({
  className = "",
  totalLoadsCount = 245,
  deliveredCount = 192,
  inTransitCount = 16,
}) => {
  const [timeRange, setTimeRange] = useState<TimeRange>("month");
  const [chartView, setChartView] = useState<ChartViewType>("revenue_growth");

  // Amounts are VND; there is no currency switch (owner decision 2026-12-17).
  const formatMoney = formatVndShort;
  const formatCompact = formatVndAxis;

  // Current series based on selected timeRange
  const activeSeries = useMemo(() => {
    switch (timeRange) {
      case "week":
        return DAILY_SERIES;
      case "month":
        return WEEKLY_SERIES;
      case "quarter":
      case "year":
      default:
        return MONTHLY_SERIES;
    }
  }, [timeRange]);

  // Dynamic summary figures for active period
  const periodSummary = useMemo(() => {
    const totalRev = activeSeries.reduce((acc, p) => acc + p.revenue, 0);
    const totalCost = activeSeries.reduce((acc, p) => acc + p.operatingCost, 0);
    const totalNetProfit = activeSeries.reduce((acc, p) => acc + p.netProfit, 0);
    const totalTrips = activeSeries.reduce((acc, p) => acc + p.tripsCount, 0);
    const avgOtd = Math.round((activeSeries.reduce((acc, p) => acc + p.otdPercent, 0) / activeSeries.length) * 10) / 10;
    const avgMargin = totalRev > 0 ? ((totalNetProfit / totalRev) * 100).toFixed(1) : "25.0";
    const lastGrowth = activeSeries[activeSeries.length - 1]?.growthRate ?? 18.4;

    return {
      totalRev,
      totalCost,
      totalNetProfit,
      totalTrips,
      avgOtd,
      avgMargin,
      lastGrowth,
    };
  }, [activeSeries]);

  const exportMenuItems: MenuProps["items"] = useMemo(
    () => [
      {
        key: "economic_csv",
        icon: <FileSpreadsheet size={15} style={{ color: "#16a34a" }} />,
        label: "Xuất Excel/CSV: Doanh thu & Tăng trưởng vận hành",
        onClick: () => {
          const timeRangeLabel =
            timeRange === "week"
              ? "7_Ngay_Qua"
              : timeRange === "month"
              ? "Thang_Nay"
              : timeRange === "quarter"
              ? "Quy_Nay"
              : "6_Thang_Nam";
          exportEconomicOverviewCsv(activeSeries, timeRangeLabel, {
            totalRevenue: periodSummary.totalRev,
            netProfit: periodSummary.totalNetProfit,
            totalLoads: totalLoadsCount,
            deliveredLoads: deliveredCount,
            inTransitLoads: inTransitCount,
            averageOtd: periodSummary.avgOtd,
            profitMargin: periodSummary.avgMargin,
            growthRate: periodSummary.lastGrowth,
          });
          message.success("Đã xuất tệp CSV/Excel Doanh thu & Tăng trưởng vận hành!");
        },
      },
      {
        key: "drivers_csv",
        icon: <FileSpreadsheet size={15} style={{ color: "#2563eb" }} />,
        label: "Xuất Excel/CSV: Bảng xếp hạng Top Tài xế & SLA",
        onClick: () => {
          exportDriversLeaderboardCsv(TOP_DRIVERS);
          message.success("Đã xuất tệp CSV/Excel Bảng xếp hạng tài xế thành công!");
        },
      },
      {
        key: "corridors_csv",
        icon: <FileSpreadsheet size={15} style={{ color: "#d97706" }} />,
        label: "Xuất Excel/CSV: Tuyến vận chuyển trọng điểm",
        onClick: () => {
          exportCorridorsCsv(CORRIDOR_STATS);
          message.success("Đã xuất tệp CSV/Excel Tuyến vận chuyển trọng điểm thành công!");
        },
      },
      {
        type: "divider",
      },
      {
        key: "print_pdf",
        icon: <Printer size={15} style={{ color: "#7c3aed" }} />,
        label: "In / Lưu PDF Báo cáo Quản trị (A4)",
        onClick: () => {
          message.info("Đang khởi tạo bản in báo cáo Dashboard...");
          setTimeout(() => {
            triggerDashboardPrint();
          }, 150);
        },
      },
    ],
    [activeSeries, timeRange, periodSummary, totalLoadsCount, deliveredCount, inTransitCount]
  );

  return (
    <section className={`ops-economic-section ${className}`} aria-label="Tổng quan Kinh tế & Tăng trưởng Vận hành">
      {/* 1. Control Header */}
      <div className="ops-economic-section__header">
        <div className="ops-economic-section__title-group">
          <div className="ops-econ-icon-badge" aria-hidden="true">
            <TrendingUp size={20} />
          </div>
          <div>
            <h2>Tổng quan Kinh tế & Biểu đồ Tăng trưởng Vận hành</h2>
            <p>Theo dõi xu hướng doanh thu, lợi nhuận, sản lượng chuyến xe và xếp hạng tài xế (245 lô hàng)</p>
          </div>
        </div>

        <div className="ops-economic-section__controls">
          <Segmented<TimeRange>
            options={[
              { label: "7 ngày qua", value: "week" },
              { label: "Tháng này (Tuần)", value: "month" },
              { label: "Quý này", value: "quarter" },
              { label: "6 tháng / Năm", value: "year" },
            ]}
            value={timeRange}
            onChange={(val) => setTimeRange(val)}
          />

          <Dropdown menu={{ items: exportMenuItems }} placement="bottomRight" arrow>
            <Button
              className="ops-btn-export"
              icon={<Download size={14} />}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                borderColor: "#cbd5e1",
                fontWeight: 600,
                color: "#1e293b",
                background: "#f8fafc",
              }}
            >
              <span>Xuất báo cáo</span>
              <ChevronDown size={13} style={{ opacity: 0.7 }} />
            </Button>
          </Dropdown>
        </div>
      </div>

      {/* 2. Top Metric Cards */}
      <div className="ops-economic-section__kpis">
        {/* Doanh thu */}
        <div className="ops-econ-kpi-card">
          <div className="ops-econ-kpi-card__top">
            <span className="ops-econ-kpi-card__label">Tổng Doanh thu</span>
            <div className="ops-econ-kpi-card__icon ops-econ-kpi-card__icon--revenue">
              <DollarSign size={18} />
            </div>
          </div>
          <div className="ops-econ-kpi-card__value">{formatMoney(periodSummary.totalRev)}</div>
          <div className="ops-econ-kpi-card__footer">
            <span className="ops-econ-kpi-card__badge ops-econ-kpi-card__badge--up">
              <ArrowUpRight size={13} /> +{periodSummary.lastGrowth}%
            </span>
            <span>Mục tiêu đạt 104.2%</span>
          </div>
        </div>

        {/* Lợi nhuận ròng */}
        <div className="ops-econ-kpi-card">
          <div className="ops-econ-kpi-card__top">
            <span className="ops-econ-kpi-card__label">Lợi nhuận ròng (Net Profit)</span>
            <div className="ops-econ-kpi-card__icon ops-econ-kpi-card__icon--profit">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="ops-econ-kpi-card__value">{formatMoney(periodSummary.totalNetProfit)}</div>
          <div className="ops-econ-kpi-card__footer">
            <span className="ops-econ-kpi-card__badge ops-econ-kpi-card__badge--up">
              Biên {periodSummary.avgMargin}%
            </span>
            <span>Tăng +3.8% so với kỳ trước</span>
          </div>
        </div>

        {/* Tổng chuyến đi */}
        <div className="ops-econ-kpi-card">
          <div className="ops-econ-kpi-card__top">
            <span className="ops-econ-kpi-card__label">Tổng Chuyến & Lô hàng</span>
            <div className="ops-econ-kpi-card__icon ops-econ-kpi-card__icon--trips">
              <Truck size={18} />
            </div>
          </div>
          <div className="ops-econ-kpi-card__value">{totalLoadsCount} chuyến</div>
          <div className="ops-econ-kpi-card__footer">
            <span className="ops-econ-kpi-card__badge ops-econ-kpi-card__badge--neutral">
              {deliveredCount} hoàn thành
            </span>
            <span style={{ color: "#2563eb", fontWeight: 600 }}>{inTransitCount} xe trên đường</span>
          </div>
        </div>

        {/* Tỷ lệ đúng giờ */}
        <div className="ops-econ-kpi-card">
          <div className="ops-econ-kpi-card__top">
            <span className="ops-econ-kpi-card__label">Đúng giờ & SLA</span>
            <div className="ops-econ-kpi-card__icon ops-econ-kpi-card__icon--otd">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="ops-econ-kpi-card__value">{periodSummary.avgOtd}% OTD</div>
          <div className="ops-econ-kpi-card__footer">
            <span className="ops-econ-kpi-card__badge ops-econ-kpi-card__badge--up">
              ⭐ 4.94 / 5.0
            </span>
            <span>Vượt SLA chuẩn (+2.2%)</span>
          </div>
        </div>
      </div>

      {/* 3. Middle Section: Charts & Key Corridors */}
      <div className="ops-economic-section__charts-grid">
        {/* Main Chart */}
        <div className="ops-chart-card">
          <div className="ops-chart-card__header">
            <div>
              <h3>
                {chartView === "revenue_growth" && "Biểu đồ Tăng trưởng Doanh thu & Lợi nhuận (Line)"}
                {chartView === "trips_trend" && "Biểu đồ Tăng trưởng Sản lượng Chuyến xe & Quãng đường"}
                {chartView === "otd_sla" && "Biểu đồ Xu hướng Đúng hạn OTD & Chất lượng Dịch vụ (SLA)"}
                {chartView === "combined" && "Biểu đồ Phân tích Doanh thu & Chi phí Vận hành"}
              </h3>
            </div>
            <Segmented<ChartViewType>
              options={[
                { label: "Tăng trưởng Doanh thu", value: "revenue_growth" },
                { label: "Sản lượng Chuyến xe", value: "trips_trend" },
                { label: "Xu hướng Đúng hạn (OTD)", value: "otd_sla" },
                { label: "Tổng hợp Cột & Đường", value: "combined" },
              ]}
              value={chartView}
              onChange={(val) => setChartView(val)}
            />
          </div>

          {/* Sub-KPI callouts above chart */}
          <div className="ops-chart-card__sub-metrics">
            <div className="ops-sub-metric-item">
              <span className="ops-sub-metric-item__label">Tốc độ Tăng trưởng</span>
              <div className="ops-sub-metric-item__val">
                <span className="ops-growth-pill">
                  <ArrowUpRight size={12} /> +{periodSummary.lastGrowth}%
                </span>
                <span>MoM</span>
              </div>
            </div>
            <div className="ops-sub-metric-item">
              <span className="ops-sub-metric-item__label">Doanh thu / Chuyến</span>
              <div className="ops-sub-metric-item__val">
                {formatMoney(Math.round(periodSummary.totalRev / (periodSummary.totalTrips || 1)))}
              </div>
            </div>
            <div className="ops-sub-metric-item">
              <span className="ops-sub-metric-item__label">Biên Lợi nhuận ròng</span>
              <div className="ops-sub-metric-item__val" style={{ color: "#059669" }}>
                {periodSummary.avgMargin}%
              </div>
            </div>
            <div className="ops-sub-metric-item">
              <span className="ops-sub-metric-item__label">Hiệu suất Đúng hẹn SLA</span>
              <div className="ops-sub-metric-item__val" style={{ color: "#2563eb" }}>
                {periodSummary.avgOtd}%
              </div>
            </div>
          </div>

          <div className="ops-chart-card__content">
            <ResponsiveContainer width="100%" height={310}>
              {/* 1. Line Growth: Revenue, Cost & Net Profit Lines */}
              {chartView === "revenue_growth" ? (
                <ComposedChart data={activeSeries} margin={{ top: 12, right: 24, bottom: 4, left: 10 }}>
                  <defs>
                    <linearGradient id="growthAreaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1677e8" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#1677e8" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="profitAreaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="label" stroke="#94a3b8" tick={{ fontSize: 12 }} tickLine={false} />
                  <YAxis stroke="#94a3b8" tickFormatter={formatCompact} tick={{ fontSize: 12 }} tickLine={false} width={62} />
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => {
                      const num = typeof value === "number" ? value : Number(value) || 0;
                      return [formatMoney(num), String(name || "")];
                    }}
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "none",
                      borderRadius: "10px",
                      color: "#fff",
                      fontSize: "12.5px",
                      boxShadow: "0 6px 18px rgba(0,0,0,0.25)",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12.5px", paddingTop: "10px" }} />
                  {/* Revenue Growth Line & Area */}
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Doanh thu gộp (Gross Revenue)"
                    stroke="#1677e8"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#growthAreaGradient)"
                    dot={{ fill: "#1677e8", r: 4, strokeWidth: 1, stroke: "#fff" }}
                    activeDot={{ r: 6, fill: "#1677e8" }}
                  />
                  {/* Cost Trend Line */}
                  <Line
                    type="monotone"
                    dataKey="operatingCost"
                    name="Chi phí vận hành (Operating Cost)"
                    stroke="#f59e0b"
                    strokeWidth={2.2}
                    strokeDasharray="4 3"
                    dot={{ fill: "#f59e0b", r: 3 }}
                  />
                  {/* Net Profit Line */}
                  <Line
                    type="monotone"
                    dataKey="netProfit"
                    name="Lợi nhuận ròng (Net Profit)"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ fill: "#10b981", r: 5, strokeWidth: 2, stroke: "#fff" }}
                    activeDot={{ r: 7, fill: "#10b981" }}
                  />
                </ComposedChart>
              ) : chartView === "trips_trend" ? (
                /* 2. Line Trips Trend: Completed Trips & In-Transit Lines */
                <ComposedChart data={activeSeries} margin={{ top: 12, right: 24, bottom: 4, left: 10 }}>
                  <defs>
                    <linearGradient id="tripsAreaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="label" stroke="#94a3b8" tick={{ fontSize: 12 }} tickLine={false} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} tickLine={false} width={45} />
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => {
                      const num = typeof value === "number" ? value : Number(value) || 0;
                      return [`${num} chuyến`, String(name || "")];
                    }}
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "none",
                      borderRadius: "10px",
                      color: "#fff",
                      fontSize: "12.5px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12.5px", paddingTop: "10px" }} />
                  <Area
                    type="monotone"
                    dataKey="tripsCount"
                    name="Số chuyến xe hoàn thành"
                    stroke="#8b5cf6"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#tripsAreaGradient)"
                    dot={{ fill: "#8b5cf6", r: 5, strokeWidth: 2, stroke: "#fff" }}
                    activeDot={{ r: 7, fill: "#8b5cf6" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="inTransitCount"
                    name="Xe đang vận chuyển (In-Transit)"
                    stroke="#0284c7"
                    strokeWidth={2.5}
                    dot={{ fill: "#0284c7", r: 4 }}
                  />
                </ComposedChart>
              ) : chartView === "otd_sla" ? (
                /* 3. Line OTD & SLA Trendline */
                <ComposedChart data={activeSeries} margin={{ top: 12, right: 24, bottom: 4, left: 10 }}>
                  <CartesianGrid stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="label" stroke="#94a3b8" tick={{ fontSize: 12 }} tickLine={false} />
                  <YAxis
                    stroke="#94a3b8"
                    domain={[92, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    width={50}
                  />
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => {
                      const num = typeof value === "number" ? value : Number(value) || 0;
                      return [`${num}%`, String(name || "")];
                    }}
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "none",
                      borderRadius: "10px",
                      color: "#fff",
                      fontSize: "12.5px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12.5px", paddingTop: "10px" }} />
                  <ReferenceLine y={96} label="Mục tiêu SLA (96%)" stroke="#ef4444" strokeDasharray="4 4" />
                  <Line
                    type="monotone"
                    dataKey="otdPercent"
                    name="Tỷ lệ giao hàng đúng hẹn (OTD %)"
                    stroke="#0ea5e9"
                    strokeWidth={3.5}
                    dot={{ fill: "#0ea5e9", r: 5, strokeWidth: 2, stroke: "#fff" }}
                    activeDot={{ r: 8, fill: "#0ea5e9" }}
                  />
                </ComposedChart>
              ) : (
                /* 4. Combined Bar & Line Chart */
                <ComposedChart data={activeSeries} margin={{ top: 12, right: 24, bottom: 4, left: 10 }}>
                  <CartesianGrid stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="label" stroke="#94a3b8" tick={{ fontSize: 12 }} tickLine={false} />
                  <YAxis stroke="#94a3b8" tickFormatter={formatCompact} tick={{ fontSize: 12 }} tickLine={false} width={62} />
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => {
                      const num = typeof value === "number" ? value : Number(value) || 0;
                      return [formatMoney(num), String(name || "")];
                    }}
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "none",
                      borderRadius: "10px",
                      color: "#fff",
                      fontSize: "12.5px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12.5px", paddingTop: "10px" }} />
                  <Bar
                    dataKey="operatingCost"
                    name="Chi phí vận hành (Cost)"
                    fill="#f59e0b"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    name="Doanh thu gộp (Gross Revenue)"
                    stroke="#1677e8"
                    strokeWidth={3}
                    dot={{ fill: "#1677e8", r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="netProfit"
                    name="Lợi nhuận ròng (Net Profit)"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ fill: "#10b981", r: 4 }}
                  />
                </ComposedChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Side Corridor Breakdown */}
        <div className="ops-summary-card">
          <div className="ops-summary-card__header">
            <h3>Tuyến Vận Chuyển Trọng Điểm</h3>
            <AntTooltip title="Các tuyến có mật độ và đóng góp doanh thu cao nhất">
              <Route size={16} color="#64748b" style={{ cursor: "pointer" }} />
            </AntTooltip>
          </div>

          <ul className="ops-summary-card__corridor-list">
            {CORRIDOR_STATS.map((corridor) => (
              <li className="ops-corridor-item" key={corridor.name}>
                <div className="ops-corridor-item__top">
                  <span>{corridor.name}</span>
                  <span style={{ color: "#0f172a", fontWeight: 700 }}>
                    {formatMoney(corridor.revenue)}
                  </span>
                </div>
                <div className="ops-corridor-item__bar">
                  <i style={{ width: `${corridor.share * 100}%` }} />
                </div>
                <div className="ops-corridor-item__stats">
                  <span>{corridor.trips}</span>
                  <span style={{ color: "#059669", fontWeight: 600 }}>
                    OTD: {corridor.otd}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 4. Bottom Section: Top Drivers Leaderboard */}
      <div className="ops-economic-section__drivers">
        <div className="ops-economic-section__drivers__header">
          <div>
            <div className="ops-drivers-title">
              <h3>Bảng Xếp Hạng Top Tài Xế Tiêu Biểu</h3>
              <span className="ops-badge-star">
                <Star size={12} fill="#d97706" /> Top Performers
              </span>
            </div>
            <p>Tôn vinh các tài xế có sản lượng chuyến, tỷ lệ đúng giờ và doanh thu đóng góp cao nhất trong hệ thống</p>
          </div>
          <span style={{ fontSize: "12px", color: "#64748b" }}>
            Tổng cộng: <strong>24 tài xế đang hoạt động</strong>
          </span>
        </div>

        <div className="ops-drivers-table-wrapper">
          <table className="ops-drivers-table">
            <thead>
              <tr>
                <th style={{ width: "60px", textAlign: "center" }}>Hạng</th>
                <th>Tài xế & Phương tiện</th>
                <th>Sản lượng Chuyến</th>
                <th>Doanh thu Đóng góp</th>
                <th>Tỷ lệ Đúng giờ</th>
                <th>Đánh giá SLA</th>
                <th>Trạng thái Hiện tại</th>
              </tr>
            </thead>
            <tbody>
              {TOP_DRIVERS.map((driver) => {
                const rankClass =
                  driver.rank === 1
                    ? "ops-rank-badge--gold"
                    : driver.rank === 2
                    ? "ops-rank-badge--silver"
                    : driver.rank === 3
                    ? "ops-rank-badge--bronze"
                    : "ops-rank-badge--normal";

                const statusClass =
                  driver.status === "in_transit"
                    ? "ops-status-tag--intransit"
                    : driver.status === "ready"
                    ? "ops-status-tag--ready"
                    : driver.status === "unloading"
                    ? "ops-status-tag--unloading"
                    : "ops-status-tag--maintenance";

                return (
                  <tr key={driver.id}>
                    <td style={{ textAlign: "center" }}>
                      <span className={`ops-rank-badge ${rankClass}`}>
                        {driver.rank === 1 ? "🥇" : driver.rank === 2 ? "🥈" : driver.rank === 3 ? "🥉" : driver.rank}
                      </span>
                    </td>
                    <td>
                      <div className="ops-driver-profile">
                        <div
                          className="ops-driver-profile__avatar"
                          style={{ background: driver.avatarBg }}
                        >
                          {driver.avatarText}
                        </div>
                        <div className="ops-driver-profile__info">
                          <strong>{driver.name}</strong>
                          <span>
                            {driver.vehiclePlate} · {driver.vehicleType}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="ops-progress-mini">
                        <div className="ops-progress-mini__bar">
                          <i style={{ width: `${driver.tripsPercent}%` }} />
                        </div>
                        <span>{driver.completedTrips}</span>
                      </div>
                    </td>
                    <td>
                      <strong style={{ color: "#0f172a", fontSize: "13.5px" }}>
                        {formatMoney(driver.revenue)}
                      </strong>
                    </td>
                    <td>
                      <span style={{ color: "#059669", fontWeight: 700, fontSize: "13px" }}>
                        {driver.otdRate}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <Star size={13} fill="#eab308" color="#eab308" />
                        <span style={{ fontWeight: 700, color: "#1e293b" }}>{driver.rating}</span>
                        <span style={{ fontSize: "11px", color: "#64748b" }}>/ 5.0</span>
                      </div>
                    </td>
                    <td>
                      <span className={`ops-status-tag ${statusClass}`}>
                        <i /> {driver.statusText}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default EconomicPerformanceSection;
