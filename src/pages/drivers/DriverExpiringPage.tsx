/** Giấy tờ của tài xế sắp hết hạn, để gia hạn trước khi tài xế không được xếp chuyến. */
import { DownloadOutlined } from "@ant-design/icons";
import { Alert, Button, Flex, Grid } from "antd";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { RefreshButton } from "@/components/crud/RefreshButton";
import { ResourceStatusTabs } from "@/components/crud/ResourceStatusTabs";
import { EXPIRING_TYPES, expiringPaperColumns } from "@/components/drivers/expiringPaperColumns";
import { BaseTable } from "@/components/ui/BaseTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import {
  EXPIRY_WINDOWS,
  useExpiringPapers,
  useExpiringPapersExport,
  type ExpiringPaper,
} from "@/hooks/drivers/useExpiringPapers";
import { normalizePage, normalizePageSize } from "@/utils/http/querySerializer";

const TITLE_ID = "expiring-papers-title";
const [DEFAULT_WINDOW, ...OTHER_WINDOWS] = EXPIRY_WINDOWS;

/** Bộ lọc và trang đang xem nằm trên thanh địa chỉ. */
const useExpiringParams = () => {
  const [params, setParams] = useSearchParams();
  return {
    days: OTHER_WINDOWS.find((days) => String(days) === params.get("days")) ?? DEFAULT_WINDOW,
    page: normalizePage(Number(params.get("page") ?? undefined)),
    pageSize: normalizePageSize(Number(params.get("pageSize") ?? undefined)),
    /** Đổi bộ lọc thì về trang đầu, trừ khi chính `page` được truyền vào. */
    setParam: (changes: Record<string, string | undefined>) => {
      const next = new URLSearchParams(params);
      Object.entries({ page: undefined, ...changes }).forEach(([key, value]) => {
        if (value) next.set(key, value);
        else next.delete(key);
      });
      setParams(next);
    },
    type: EXPIRING_TYPES.find((type) => type === params.get("type")),
  };
};

export const DriverExpiringPage = () => {
  const { t } = useTranslation();
  const { date } = useDriverFormat();
  const { days, page, pageSize, setParam, type } = useExpiringParams();
  const papers = useExpiringPapers({ days, page, pageSize, type });
  const { exportPapers, isExporting } = useExpiringPapersExport();
  // Trên điện thoại nút xuất chỉ còn biểu tượng để nhường chỗ cho hàng tab.
  const { sm: hasRoom = true } = Grid.useBreakpoint();
  const windowLabel = (count: number | string) => t("expiringPapers.within", { count: Number(count) });

  return (
    <main aria-labelledby={TITLE_ID} className="resource-list-page">
      <PageHeader
        breadcrumb={[t("navigation.zones.fleet"), t("expiringPapers.title")]}
        id={TITLE_ID}
        showTitle
        summary={t("expiringPapers.summary")}
        title={t("expiringPapers.title")}
      />
      <Alert message={t("expiringPapers.notice")} showIcon type="error" />

      <div className="resource-list-card">
        <ResourceStatusTabs
          allLabel={windowLabel(DEFAULT_WINDOW)}
          counts={papers.counts && { ...papers.counts, all: papers.counts[DEFAULT_WINDOW] }}
          extra={
            <Flex align="center" gap={8}>
              <Button
                aria-label={t("expiringPapers.export")}
                disabled={papers.total === 0}
                icon={<DownloadOutlined />}
                loading={isExporting}
                onClick={() => void exportPapers({ days, type })}
              >
                {hasRoom ? t("expiringPapers.export") : null}
              </Button>
              <RefreshButton isFetching={papers.isFetching} onClick={papers.refetch} />
            </Flex>
          }
          labelOf={windowLabel}
          onChange={(value) => setParam({ days: value })}
          statuses={OTHER_WINDOWS.map(String)}
          value={days === DEFAULT_WINDOW ? undefined : String(days)}
        />
        <BaseTable<ExpiringPaper>
          columns={expiringPaperColumns({ date, t, type })}
          emptyText={<EmptyState description={t("expiringPapers.empty", { count: days })} />}
          fitToShell
          queryResult={papers}
          tableProps={{
            dataSource: papers.rows,
            loading: papers.isLoading,
            onChange: (_pagination, filters, _sorter, { action }) => {
              if (action === "filter") setParam({ type: filters.type?.[0] === undefined ? undefined : String(filters.type[0]) });
            },
            pagination: {
              current: page,
              onChange: (nextPage, nextSize) =>
                setParam({ page: String(nextSize === pageSize ? nextPage : 1), pageSize: String(nextSize) }),
              pageSize,
              total: papers.total,
            },
          }}
        />
      </div>
    </main>
  );
};
