/** Tìm đơn hàng, chuyến xe và xe cho ô tìm nhanh, qua tham số `search` có sẵn của từng API. */
import { useList } from "@refinedev/core";
import { useTranslation } from "react-i18next";

import { routes } from "@/constants/routes";
import { useDebouncedSearch } from "@/hooks/ui/useDebouncedSearch";
import type { ApiHttpError } from "@/lib/httpError";
import { translateOptional } from "@/locales";
import type { Load } from "@/types/loads/load.types";
import type { StatusTone } from "@/types/status.types";
import type { Trip } from "@/types/trips/trip.types";
import type { Truck } from "@/types/trucks/truck.types";
import { statusOptionKey } from "@/utils/status/statusMatch";
import { statusTone } from "@/utils/status/statusTone";
import { getTripStatusLabel } from "@/utils/trips/tripDisplay";

const MIN_LENGTH = 2;
const MAX_PER_GROUP = 5;

type SearchableResource = "loads" | "trips" | "trucks";

export interface FoundRecord {
  key: string;
  title: string;
  detail?: string;
  route: string;
  status?: { label: string; tone: StatusTone };
}

export interface FoundGroup {
  resource: SearchableResource;
  records: FoundRecord[];
  isError: boolean;
}

const useResourceSearch = <TRecord extends { id?: string }>(
  resource: SearchableResource,
  term: string,
  allowed: boolean,
) =>
  useList<TRecord, ApiHttpError>({
    resource,
    filters: [{ field: "search", operator: "contains", value: term }],
    pagination: { pageSize: MAX_PER_GROUP },
    errorNotification: false,
    queryOptions: { enabled: allowed && term.length >= MIN_LENGTH, retry: false, staleTime: 30_000 },
  });

export const useRecordSearch = (
  query: string,
  allowedKeys: ReadonlySet<string>,
) => {
  const { t, i18n } = useTranslation();
  const trimmed = query.trim();
  const term = useDebouncedSearch(trimmed);
  const loads = useResourceSearch<Load>("loads", term, allowedKeys.has("res:loads"));
  const trips = useResourceSearch<Trip>("trips", term, allowedKeys.has("res:trips"));
  const trucks = useResourceSearch<Truck>("trucks", term, allowedKeys.has("res:trucks"));

  const active = trimmed.length >= MIN_LENGTH;
  const optionLabel = (status: string) =>
    translateOptional(i18n, (key) => t(key), statusOptionKey(status), status);
  const toRecord = (
    resource: SearchableResource,
    record: { id?: string; status?: string },
    title: string,
    details: readonly (string | null | undefined)[],
    label: (status: string) => string = optionLabel,
  ): FoundRecord => ({
    key: `${resource}:${record.id}`,
    title,
    detail: details.filter(Boolean).join(" · ") || undefined,
    route: routes.resources[resource].show.replace(":id", String(record.id)),
    status: record.status
      ? { label: label(record.status), tone: statusTone(record.status, resource) }
      : undefined,
  });

  const groups: FoundGroup[] = active
    ? [
        {
          resource: "loads",
          isError: loads.isError,
          records: (loads.data?.data ?? []).map((load) =>
            toRecord("loads", load, load.name || `#${load.number}`, [load.name ? `#${load.number}` : "", load.customerName]),
          ),
        },
        {
          resource: "trips",
          isError: trips.isError,
          records: (trips.data?.data ?? []).map((trip) =>
            toRecord("trips", trip, trip.name || `#${trip.number}`, [trip.name ? `#${trip.number}` : "", trip.truckNumber], (status) => getTripStatusLabel(status, t)),
          ),
        },
        {
          resource: "trucks",
          isError: trucks.isError,
          records: (trucks.data?.data ?? []).map((truck) =>
            toRecord("trucks", truck, truck.licensePlate || truck.number, [truck.licensePlate ? truck.number : ""]),
          ),
        },
      ]
    : [];

  return {
    groups,
    // Chữ vừa gõ chưa kịp gửi đi cũng tính là đang tìm, để không báo "không thấy" quá sớm.
    isSearching:
      active &&
      (term !== trimmed || [loads, trips, trucks].some((result) => result.isFetching)),
    retry: () =>
      [loads, trips, trucks]
        .filter((result) => result.isError)
        .forEach((result) => void result.refetch()),
  };
};
