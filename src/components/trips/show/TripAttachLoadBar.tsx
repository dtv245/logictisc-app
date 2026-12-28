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
import { unattachableLoadReason } from "@/utils/trips/attachableLoad";

import styles from "./TripShowPage.module.css";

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

  // L-12: đơn không gắn được (đang chạy, đã đóng, đã thuộc chuyến) hiện mờ kèm lý do thay vì cho chọn rồi báo 409.
  const loadOptions = useMemo(() => {
    const items = loadsQuery.data?.data?.items ?? [];
    return items
      .filter((load) => Boolean(load.id) && !attachedLoadIds.has(String(load.id)))
      .map((load) => {
        const disabledReason = unattachableLoadReason(load as unknown as Record<string, unknown>, t, {
          attachedLoadIds,
        });
        return {
          disabled: Boolean(disabledReason),
          disabledReason: typeof disabledReason === "string" ? disabledReason : undefined,
          label: `#${load.number} · ${load.name}`,
          value: String(load.id),
        };
      });
  }, [attachedLoadIds, loadsQuery.data?.data?.items, t]);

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
          {t("trips.stops.attachLoadTitle")}
        </Typography.Text>
        <div>
          <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>
            {t("trips.stops.attachLoadHint")}
          </Typography.Text>
        </div>
      </div>

      {loadsQuery.isError ? (
        <Alert
          type="error"
          showIcon
          message={t("trips.stops.loadsFetchError")}
          action={
            <Button size="small" onClick={() => void loadsQuery.refetch()}>
              {t("actions.retry")}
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
          placeholder={t("trips.stops.attachLoadPlaceholder")}
          aria-label={t("trips.stops.attachLoadTitle")}
          loading={loadsQuery.isLoading}
          value={selectedLoadId ?? undefined}
          onSearch={setSearch}
          onChange={(value) => setSelectedLoadId(value ?? null)}
          notFoundContent={
            loadsQuery.isLoading
              ? undefined
              : t("trips.stops.attachLoadEmpty")
          }
          optionRender={(option) => {
            const data = option.data as { disabledReason?: string; label?: string };
            return (
              <div style={{ lineHeight: 1.35, paddingBlock: 2 }}>
                <div>{data.label}</div>
                {data.disabledReason ? (
                  <div style={{ fontSize: 12, opacity: 0.72 }}>{data.disabledReason}</div>
                ) : null}
              </div>
            );
          }}
          options={loadOptions}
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
            {t("trips.stops.attachLoadSubmit")}
          </Button>
          <Button onClick={onCancel} disabled={isSubmitting}>
            {t("actions.cancel")}
          </Button>
        </Space>
      </div>
    </div>
  );
};
