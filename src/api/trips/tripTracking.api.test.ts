import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchTripPlans } from "@/api/trips/tripTracking.api";

const replies = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));

vi.mock("@/lib/apiClient", () => ({
  getLogisticsApiClient: () => ({
    instance: {
      get: async (url: string) => {
        if (url in replies.current) return { data: replies.current[url] };
        throw new Error(`no reply for ${url}`);
      },
    },
  }),
}));

describe("fetchTripPlans", () => {
  beforeEach(() => {
    replies.current = {
      "/api/trips/t1/stops": [{ id: "b", order: 2 }, { id: "a", order: 1 }],
      "/api/trips/t1/eta": { stops: [{ stopId: "b", lateMinutes: 35 }] },
      "/api/trips/t2/stops": [{ id: "c", order: 1 }],
    };
  });

  it("xếp điểm dừng theo thứ tự và kèm giờ dự kiến", async () => {
    const { t1 } = await fetchTripPlans(["t1"]);
    expect(t1.stops.map(({ id }) => id)).toEqual(["a", "b"]);
    expect(t1.etas).toEqual([{ stopId: "b", lateMinutes: 35 }]);
  });

  it("một chuyến lỗi không làm mất các chuyến khác", async () => {
    const plans = await fetchTripPlans(["t1", "t2", "t3"]);
    expect(Object.keys(plans)).toEqual(["t1", "t2"]);
    expect(plans.t2).toMatchObject({ etas: [], stops: [{ id: "c" }] });
  });

  it("chuyến chờ phát lệnh chỉ cần điểm dừng nên không hỏi giờ dự kiến", async () => {
    const { t1 } = await fetchTripPlans(["t1"], { withEta: false });
    expect(t1).toMatchObject({ etas: [], stops: [{ id: "a" }, { id: "b" }] });
  });
});
