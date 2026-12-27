/** Displays the authoritative load report; never derives missing financial values. */
import { Spin } from "antd";

import { ProfitabilitySummary } from "@/components/profitability/ProfitabilitySummary";
import { EmptyState } from "@/components/ui/EmptyState";
import { QueryErrorState } from "@/components/ui/ErrorStates";
import { useLoadFinancialSummary } from "@/hooks/loads/useLoadFinancialSummary";

export const LoadFinancialSummary = ({ loadId }: { loadId: string }) => {
  const { query, report } = useLoadFinancialSummary(loadId);
  if (query.isError) return <QueryErrorState description={query.error?.message}
    onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  if (query.isLoading) return <Spin />;
  if (!report) return <EmptyState />;
  return <ProfitabilitySummary report={report} />;
};
