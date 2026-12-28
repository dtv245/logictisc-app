/**
 * Thanh gắn đơn hàng (Load) trực tiếp vào chuyến xe trên tab "Lộ trình & Điểm dừng".
 * Gọi GET /api/loads (lọc bỏ đơn đã đóng và đơn đã gắn vào chuyến) và POST /api/trips/{id}/loads.
 */
import { PlusOutlined } from "@ant-design/icons";
import { useCustom } from "@refinedev/core";
import { Alert, Button, Select, Space, Typography } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { tmsEndpoints } from "@/api/tms-flow/tmsFlow.api";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useDebouncedSearch } from "@/hooks/ui/useDebouncedSearch";
import type { ApiError } from "@/types/api.types";
import type { Load } from "@/types/loads/load.types";

import styles from "./TripShowPage.module.css";

const FINAL_LOAD_STATUSES = new Set(["DELIVERED", "CANCELLED", "COMPLETED"]);

export interface TripAttachLoadBarProps {
  attachedLoadIds: ReadonlySet<string>;
  isSubmitting: boolean;
  error?: string | null;
  onAttach: (loadId: string) => Promise<boolean>;
  onCancel: () => void;
}

export const TripAttachLoadBar = ({
  attachedLoadIds,
  isSubmitting,
  error,
  onAttach,
  onCancel,
}: TripAttachLoadBarProps) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const [search, setSearch] = useState("");
  const debounced = useDebouncedSearch(search, 350);
  const [selectedLoadId, setSelectedLoadId] = useState<string | null>(null);

  const loadsQuery = useCustom<{ items?: Load[] }, ApiError>({
    url: tmsEndpoints.loads,
    method: "get",
    config: { query: { search: debounced.trim() || undefined, page: 1, pageSize: 50 } },
    queryOptions: { retry: false },
    errorNotification: false,
  });

  const eligibleLoads = useMemo(() => {
    const items = loadsQuery.data?.data?.items ?? [];
    return items.filter((load) => {
      const id = String(load.id ?? "");
      if (!id || attachedLoadIds.has(id)) return false;
      return !FINAL_LOAD_STATUSES.has(String(load.status ?? "").toUpperCase());
    });
  }, [attachedLoadIds, loadsQuery.data?.data?.items]);

  const handleConfirm = () =>
    guard(async () => {
      if (!selectedLoadId) return;
      const ok = await onAttach(selectedLoadId);
      if (ok) {
        setSelectedLoadId(null);
        setSearch("");
      }
    });

  return (
    <div className={styles.attachBar} data-testid="trip-attach-load-bar">
      <div>
        <Typography.Text strong>
          {t("trips.stops.attachLoadTitle", "Gắn đơn hàng vào chuyến")}
        </Typography.Text>
        <div>
          <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>
            {t(
              "trips.stops.attachLoadHint",
              "Hệ thống sẽ thêm điểm lấy và điểm giao của đơn hàng vào cuối lộ trình chuyến.",
            )}
          </Typography.Text>
        </div>
      </div>

      {loadsQuery.isError ? (
        <Alert
          type="error"
          showIcon
          message={t("trips.stops.loadsFetchError", "Không thể tải danh sách đơn hàng")}
          action={
            <Button size="small" onClick={() => void loadsQuery.refetch()}>
              {t("actions.retry", "Thử lại")}
            </Button>
          }
        />
      ) : null}

      {error ? (
        <Alert type="error" showIcon message={error} data-testid="trip-attach-load-error" />
      ) : null}

      <div className={styles.attachBarRow}>
        <Select<string>
          showSearch
          allowClear
          filterOption={false}
          style={{ minWidth: 320, flex: "1 1 280px" }}
          placeholder={t("trips.stops.attachLoadPlaceholder", "Tìm theo mã hoặc tên đơn hàng...")}
          aria-label={t("trips.stops.attachLoadTitle", "Gắn đơn hàng vào chuyến")}
          loading={loadsQuery.isLoading}
          value={selectedLoadId ?? undefined}
          onSearch={setSearch}
          onChange={(value) => setSelectedLoadId(value ?? null)}
          notFoundContent={
            loadsQuery.isLoading
              ? undefined
              : t("trips.stops.attachLoadEmpty", "Không có đơn hàng phù hợp để gắn")
          }
          options={eligibleLoads.map((load) => ({
            value: String(load.id),
            label: `#${load.number} · ${load.name}`,
          }))}
          data-testid="trip-attach-load-select"
        />
        <Space wrap>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            disabled={!selectedLoadId}
            loading={isSubmitting}
            onClick={() => void handleConfirm()}
            data-testid="trip-attach-load-submit"
          >
            {t("trips.stops.attachLoadSubmit", "Xác nhận gắn")}
          </Button>
          <Button onClick={onCancel} disabled={isSubmitting}>
            {t("actions.cancel", "Hủy")}
          </Button>
        </Space>
      </div>
    </div>
  );
};
