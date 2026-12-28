/**
 * Gắn đơn chưa có chuyến vào một chuyến đang mở (POST /api/trips/{id}/loads).
 * Backend thêm điểm lấy và điểm giao vào cuối chuyến, kiểm tra trạng thái, xe và khóa phiên bản.
 */
import { useCustom } from "@refinedev/core";
import { Alert, App, Button, Flex, Select, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { tmsEndpoints } from "@/api/tms-flow/tmsFlow.api";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useTripPlanningActions } from "@/hooks/trips/useTripPlanning";
import { useDebouncedSearch } from "@/hooks/ui/useDebouncedSearch";
import type { ApiError } from "@/types/api.types";
import type { Trip } from "@/types/trips/trip.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { getTripStatusLabel, isClosedTripStatus } from "@/utils/trips/tripDisplay";

export function LoadAttachTrip({ loadId, onAttached }: { loadId: string; onAttached: () => void }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const guard = useSubmitGuard();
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
  const openTrips = (tripsQuery.data?.data?.items ?? []).filter((trip) => !isClosedTripStatus(trip.status));
  const selected = openTrips.find((trip) => trip.id === tripId) ?? null;

  const attach = () =>
    guard(async () => {
      if (!selected) return;
      setError(null);
      try {
        await planning.attachLoad(selected.id, { loadId, expectedVersion: selected.version ?? 0 });
        message.success(t("loadDetail.planning.attached"));
        onAttached();
      } catch (failure) {
        setError(apiErrorText(failure, t, t("loadDetail.planning.actionError")));
        void tripsQuery.refetch();
      }
    });

  return (
    <Flex data-testid="load-attach-trip" gap={8} vertical>
      <Typography.Text type="secondary">{t("loadDetail.planning.attachHint")}</Typography.Text>
      {tripsQuery.isError ? (
        <Alert
          action={<Button onClick={() => void tripsQuery.refetch()} size="small">{t("actions.retry")}</Button>}
          message={t("loadDetail.related.tripsError")}
          showIcon
          type="error"
        />
      ) : null}
      {error ? <Alert data-testid="load-attach-error" message={error} showIcon type="error" /> : null}
      <Flex gap={8}>
        <Select
          allowClear
          aria-label={t("loadDetail.planning.attachTrip")}
          filterOption={false}
          loading={tripsQuery.isLoading}
          notFoundContent={tripsQuery.isLoading ? undefined : t("loadDetail.planning.noOpenTrips")}
          onChange={(value: string | undefined) => {
            setTripId(value ?? null);
            setError(null);
          }}
          onSearch={setSearch}
          options={openTrips.map((trip) => ({
            value: trip.id,
            label: [trip.number, trip.name, getTripStatusLabel(trip.status, t)].filter(Boolean).join(", "),
          }))}
          placeholder={t("loadDetail.planning.attachPlaceholder")}
          showSearch
          style={{ flex: 1, minWidth: 0 }}
          value={tripId}
        />
        <Button
          data-testid="load-attach-submit"
          disabled={!selected}
          loading={planning.isSubmitting}
          onClick={() => void attach()}
        >
          {t("loadDetail.planning.attach")}
        </Button>
      </Flex>
    </Flex>
  );
}
