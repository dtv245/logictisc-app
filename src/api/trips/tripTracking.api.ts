/** Điểm dừng và giờ dự kiến của nhiều chuyến một lúc, cho bản đồ đội xe. */
import { TRIP_EXECUTION_ENDPOINTS } from "@/api/trips/tripExecution.api";
import { TRIP_PLANNING_ENDPOINTS } from "@/api/trips/tripPlanning.api";
import { getLogisticsApiClient } from "@/lib/apiClient";
import type { TripPlan } from "@/types/tms-flow/fleet.types";
import type { TripEtaView } from "@/types/trips/tripPlanning.types";
import type { TripStopExecution } from "@/types/trips/trips.types";

interface TripPlanOptions {
  signal?: AbortSignal;
  /** Chuyến chưa phát lệnh chưa có giờ dự kiến nên không cần hỏi. */
  withEta?: boolean;
}

const fetchTripPlan = async (tripId: string, { signal, withEta = true }: TripPlanOptions): Promise<TripPlan> => {
  const http = getLogisticsApiClient().instance;
  const [stops, eta] = await Promise.all([
    http.get<TripStopExecution[]>(TRIP_EXECUTION_ENDPOINTS.stops(tripId), { params: { page: 1, pageSize: 100 }, signal }),
    // Không tính được giờ dự kiến thì vẫn dùng điểm dừng.
    withEta ? http.get<TripEtaView>(TRIP_PLANNING_ENDPOINTS.tripEta(tripId), { signal }).catch(() => null) : null,
  ]);
  return {
    etas: eta?.data.stops ?? [],
    serviceMinutes: eta?.data.serviceMinutesPerStop,
    stops: [...stops.data].sort((left, right) => left.order - right.order),
  };
};

/** Chuyến nào chưa đọc được điểm dừng thì vắng mặt trong kết quả. */
export const fetchTripPlans = async (
  tripIds: readonly string[],
  options: TripPlanOptions = {},
): Promise<Record<string, TripPlan>> => {
  const plans = await Promise.allSettled(tripIds.map((tripId) => fetchTripPlan(tripId, options)));
  return Object.fromEntries(
    plans.flatMap((plan, index) => (plan.status === "fulfilled" ? [[tripIds[index], plan.value]] : [])),
  );
};
