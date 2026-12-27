export type MetricAvailability = "AVAILABLE" | "PARTIAL" | "UNAVAILABLE" | "NOT_APPLICABLE";

export interface MetricDto {
  code?: string | null;
  value?: number | null;
  unit?: string | null;
  numerator?: number | null;
  denominator?: number | null;
  availability?: MetricAvailability | null;
  basis?: string | null;
  reason?: string | null;
}

export interface ReportPeriodDto {
  from?: string | null;
  to?: string | null;
}

export interface ReportCompleteness {
  sourceRowCounts?: Record<string, number> | null;
  unavailableMetrics?: string[] | null;
  limitations?: string[] | null;
}

export interface ExecutiveSummaryReport {
  period?: ReportPeriodDto | null;
  generatedAt?: string | null;
  fleetSize?: MetricDto | null;
  activeCustomers?: MetricDto | null;
  onTimeDeliveryPct?: MetricDto | null;
  trucksWithLoadsPct?: MetricDto | null;
  loadedMilesPct?: MetricDto | null;
  fleetUtilizationPct?: MetricDto | null;
  difotPct?: MetricDto | null;
  completeness?: ReportCompleteness | null;
}

export interface CustomerConcentrationReport {
  currency?: string | null;
  period?: ReportPeriodDto | null;
  totalRevenue?: MetricDto | null;
  attributedRevenue?: MetricDto | null;
  unlinkedRevenue?: MetricDto | null;
  top1Share?: MetricDto | null;
  top3Share?: MetricDto | null;
  top5Share?: MetricDto | null;
  hhi?: MetricDto | null;
  customersConsidered?: number | null;
  customersReturned?: number | null;
  customersWithoutRevenue?: number | null;
  invoicesWithoutCustomer?: number | null;
  rows?: Array<{
    customerId?: string | null;
    customerName?: string | null;
    revenue?: MetricDto | null;
    shareOfRevenue?: MetricDto | null;
    invoiceCount?: number | null;
  }> | null;
  completeness?: ReportCompleteness | null;
}

export interface CostBreakdownReport {
  currency?: string | null;
  period?: ReportPeriodDto | null;
  totalCost?: MetricDto | null;
  maintenanceCost?: MetricDto | null;
  maintenanceRecordCount?: number | null;
  ambiguousTruckLinkCount?: number | null;
  categories?: Array<{
    category?: string | null;
    currentTotal?: MetricDto | null;
    previousTotal?: MetricDto | null;
    shareOfTotal?: MetricDto | null;
    currentRowCount?: number | null;
    previousRowCount?: number | null;
  }> | null;
  completeness?: ReportCompleteness | null;
}

export interface ReceivablesAgingReport {
  currency?: string | null;
  asOf?: string | null;
  revenueWindow?: ReportPeriodDto | null;
  outstandingTotal?: MetricDto | null;
  overdueTotal?: MetricDto | null;
  dsoDays?: MetricDto | null;
  buckets?: Array<{
    id?: string | null;
    amount?: MetricDto | null;
    shareOfOutstanding?: MetricDto | null;
    invoiceCount?: number | null;
  }> | null;
  invoiceCount?: number | null;
  invoicesWithoutDueDate?: number | null;
  invoicesWithStatusPaymentMismatch?: number | null;
  unresolvedPaymentStatusCount?: number | null;
  overpaidInvoiceCount?: number | null;
  completeness?: ReportCompleteness | null;
}

export interface ReportBlock<T> {
  data: T | null;
  error: string | null;
}

export interface ExecutiveReportWorkbookData {
  companyName: string;
  from: string;
  to: string;
  exportedAt: string;
  executive: ReportBlock<ExecutiveSummaryReport>;
  revenue: ReportBlock<CustomerConcentrationReport>;
  costs: ReportBlock<CostBreakdownReport>;
  receivables: ReportBlock<ReceivablesAgingReport>;
}

export interface DriverRankingItem {
  completedLoads: number;
  driverId: string;
  driverName: string;
  /** Từ 0 tới 100. */
  onTimePercent: number;
  rank: number;
  revenue: number;
  /** Từ 0 tới 100. */
  score: number;
  totalMiles: number;
}

/** `/api/reports/drivers/ranking`: xếp hạng tài xế trong kỳ. */
export interface DriverRankingReport {
  drivers: DriverRankingItem[];
  /** Backend đang trả số mẫu, không phải số thật. */
  isMock: boolean;
}
