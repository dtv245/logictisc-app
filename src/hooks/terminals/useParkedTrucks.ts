/** Xe đang đỗ ở từng kho bãi, tính từ vị trí mới nhất của xe. */
import { useCan } from "@refinedev/core";
import { useMemo } from "react";

import { useMapTerminals } from "@/hooks/tms-flow/useMapTerminals";
import { useTmsTrucks } from "@/hooks/tms-flow/useTmsQueries";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { parkedTrucks } from "@/utils/trucks/truckPlace";

const REFRESH_MS = 60_000;
const NO_TRUCKS: readonly TruckResponse[] = [];

export const useParkedTrucks = () => {
  const canView = useCan({ action: "list", resource: "trucks" }).data?.can === true;
  const terminals = useMapTerminals();
  const { data, isError } = useTmsTrucks({ enabled: canView, refreshIntervalMs: REFRESH_MS });
  const trucks = data?.items;
  const parked = useMemo(() => parkedTrucks(trucks ?? NO_TRUCKS, terminals), [terminals, trucks]);

  return {
    /** `undefined` khi chưa biết: đang tải, lỗi, không có quyền, hoặc kho chưa có tọa độ. */
    at: (terminalId: string): readonly TruckResponse[] | undefined =>
      trucks && terminals.some(({ id }) => id === terminalId) ? parked.get(terminalId) ?? NO_TRUCKS : undefined,
    canView: canView && !isError,
  };
};
