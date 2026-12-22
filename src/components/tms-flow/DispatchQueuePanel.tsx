import { Input, Spin } from "antd";
import { Search } from "lucide-react";
import type { UIEvent, WheelEvent } from "react";
import { useTranslation } from "react-i18next";

import "@/components/tms-flow/DispatchControls.scss";
import { DispatchQueueItem } from "@/components/tms-flow/DispatchQueueItem";
import { DISPATCH_QUEUE_FILTERS } from "@/constants/tms-flow/dispatchQueue";
import type {
  TmsQueueCounts,
  TmsQueueFilter,
  TmsShipmentView,
} from "@/types/tms-flow/tmsFlow.types";

interface DispatchQueuePanelProps {
  filter: TmsQueueFilter;
  counts: TmsQueueCounts;
  query: string;
  queue: readonly TmsShipmentView[];
  selectedShipmentId: string | undefined;
  /** Shipments loaded from the server so far; falls back to the queue length. */
  loadedCount: number | undefined;
  totalItems: number | undefined;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onFilterChange: (filter: TmsQueueFilter) => void;
  onQueryChange: (query: string) => void;
  onSelectShipment: (id: string) => void;
  onLoadMore: () => void;
  onScroll: (event: UIEvent<HTMLDivElement>) => void;
  onWheel: (event: WheelEvent<HTMLDivElement>) => void;
}

/** Filter chips, search box and the infinitely loading shipment queue. */
export function DispatchQueuePanel({
  filter,
  counts,
  query,
  queue,
  selectedShipmentId,
  loadedCount,
  totalItems,
  hasNextPage,
  isFetchingNextPage,
  onFilterChange,
  onQueryChange,
  onSelectShipment,
  onLoadMore,
  onScroll,
  onWheel,
}: DispatchQueuePanelProps) {
  const { t } = useTranslation();
  return (
    <div className="tms-queue-panel">
      <Input
        allowClear
        className="tms-queue-search"
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder={t("tmsDispatch.queue.search")}
        prefix={<Search size={15} aria-hidden="true" />}
        value={query}
      />
      <div className="tms-filters" role="group" aria-label={t("tmsDispatch.queue.filterLabel")}>
        {DISPATCH_QUEUE_FILTERS.map((item) => (
          <button
            aria-pressed={filter === item.value}
            className={`tms-filter-chip${filter === item.value ? " is-active" : ""}`}
            data-testid={`dispatch-filter-${item.value}`}
            key={item.value}
            onClick={() => onFilterChange(item.value)}
            type="button"
          >
            <span>{t(`tmsDispatch.queue.filters.${item.labelKey}`)}</span>
            {item.countKey ? (
              <>
                {" "}
                <span className="tms-filter-chip__count">{counts[item.countKey]}</span>
              </>
            ) : null}
          </button>
        ))}
      </div>
      <div
        className="tms-queue"
        data-testid="dispatch-load-queue"
        onScroll={onScroll}
        onWheel={onWheel}
      >
        {queue.map((shipment) => (
          <DispatchQueueItem
            isSelected={selectedShipmentId === shipment.id}
            key={shipment.id}
            onSelect={onSelectShipment}
            shipment={shipment}
          />
        ))}
        {queue.length === 0 && !isFetchingNextPage ? (
          <p className="tms-empty">{t("tmsDispatch.queue.empty")}</p>
        ) : null}
        {isFetchingNextPage ? (
          <div
            className="tms-queue__more"
            data-testid="dispatch-queue-loading-more"
          >
            <Spin size="small" />
            <span className="tms-muted">Đang tải thêm lô hàng…</span>
          </div>
        ) : hasNextPage ? (
          <button
            className="tms-queue__more tms-queue__more--action"
            data-testid="dispatch-queue-load-more"
            onClick={onLoadMore}
            type="button"
          >
            <span>
              Đã tải {(loadedCount ?? queue.length).toLocaleString("vi-VN")}
              {totalItems
                ? `/${totalItems.toLocaleString("vi-VN")}`
                : ""}{" "}
              lô hàng · Kéo xuống để tải thêm
            </span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
