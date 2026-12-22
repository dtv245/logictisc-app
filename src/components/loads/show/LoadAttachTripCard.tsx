/**
 * Gắn Load chưa có chuyến vào một chuyến đang mở (POST /api/trips/{id}/loads).
 * Backend thêm điểm lấy + điểm giao vào cuối chuyến, kiểm tra trạng thái, xe và khóa phiên bản (expectedVersion).
 */
import { NodeIndexOutlined } from "@ant-design/icons";
import { useCustom } from "@refinedev/core";
import { Alert, App, Button, Card, Select, Space, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { tmsEndpoints } from "@/api/tms-flow/tmsFlow.api";
import { useDebouncedSearch } from "@/hooks/useDebouncedSearch";
import { useTripPlanningActions } from "@/hooks/trips/useTripPlanning";
import type { ApiError } from "@/types/api.types";
import type { Trip } from "@/types/trips/trip.types";
import { apiErrorText } from "@/utils/apiErrorText";

const CLOSED = new Set(["COMPLETED", "CANCELLED"]);

export function LoadAttachTripCard({ loadId, onAttached }: { loadId: string; onAttached: () => void }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [search, setSearch] = useState("");
  const debounced = useDebouncedSearch(search, 400);
  const [tripId, setTripId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const planning = useTripPlanningActions();

  const tripsQuery = useCustom<{ items?: Trip[] }, ApiError>({
    url: tmsEndpoints.trips,
    method: "get",
    config: { query: { search: debounced.trim() || undefined, page: 1, pageSize: 50 } },
    queryOptions: { retry: false },
    errorNotification: false,
  });
  const openTrips = (tripsQuery.data?.data?.items ?? []).filter((trip) => !CLOSED.has(String(trip.status).toUpperCase()));
  const selected = openTrips.find((trip) => trip.id === tripId) ?? null;

  const attach = async () => {
    if (!selected) return;
    setError(null);
    try {
      await planning.attachLoad(selected.id, { loadId, expectedVersion: selected.version ?? 0 });
      message.success(t("loadShow.planning.attached"));
      onAttached();
    } catch (failure) {
      setError(apiErrorText(failure, t, t("loadShow.planning.actionError")));
      void tripsQuery.refetch();
    }
  };

  return (
    <Card title={<Space><NodeIndexOutlined />{t("loadShow.planning.attachTitle")}</Space>} data-testid="load-attach-trip">
      <Typography.Paragraph type="secondary">{t("loadShow.planning.attachHint")}</Typography.Paragraph>
      {tripsQuery.isError && (
        <Alert type="error" showIcon style={{ marginBottom: 12 }} message={t("loadShow.planning.tripsError")}
          action={<Button size="small" onClick={() => void tripsQuery.refetch()}>{t("actions.retry")}</Button>} />
      )}
      {error && <Alert type="error" showIcon style={{ marginBottom: 12 }} message={error} data-testid="load-attach-error" />}
      <Space wrap>
        <Select
          showSearch
          allowClear
          filterOption={false}
          style={{ minWidth: 320 }}
          placeholder={t("loadShow.planning.attachPlaceholder")}
          aria-label={t("loadShow.planning.attachTrip")}
          loading={tripsQuery.isLoading}
          value={tripId}
          onSearch={setSearch}
          onChange={(value: string | undefined) => { setTripId(value ?? null); setError(null); }}
          notFoundContent={tripsQuery.isLoading ? undefined : t("loadShow.planning.noOpenTrips")}
          options={openTrips.map((trip) => ({
            value: trip.id,
            label: `#${trip.number} · ${trip.name} · ${t(`loadShow.tripStatus.${String(trip.status).toUpperCase()}`, { defaultValue: trip.status })}`,
          }))}
          data-testid="load-attach-trip-select"
        />
        <Button type="primary" disabled={!selected} loading={planning.isSubmitting} onClick={() => void attach()} data-testid="load-attach-submit">
          {t("loadShow.planning.attach")}
        </Button>
      </Space>
    </Card>
  );
}
