import { expect, it, vi } from "vitest";

import { fetchReport } from "@/api/dashboard/dashboard.api";

const get = vi.hoisted(() => vi.fn(async () => ({ data: { onTimeLoads: 9 } })));
vi.mock("@/lib/apiClient", () => ({ getLogisticsApiClient: () => ({ instance: { get } }) }));

it("gọi đúng báo cáo với kỳ được chọn và cho phép hủy", async () => {
  const { signal } = new AbortController();
  const params = { from: "2026-12-01", to: "2026-12-24" };
  await expect(fetchReport("onTime", params, signal)).resolves.toEqual({ onTimeLoads: 9 });
  expect(get).toHaveBeenCalledWith("/api/reports/operations/on-time-delivery", { params, signal });
});
