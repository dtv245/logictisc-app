/** Công nợ của một khách. Backend chỉ trả cho người được xem báo cáo tài chính. */
import { getLogisticsApiClient } from "@/lib/apiClient";
import type { CustomerBalanceReport } from "@/types/handoff.generated";

/** Backend mặc định USD và báo lỗi khi hóa đơn khác loại tiền, nên luôn gửi loại tiền của khách. */
export const fetchCustomerBalance = async (customerId: string, currency: string, signal?: AbortSignal) => {
  const { data } = await getLogisticsApiClient().instance.get<CustomerBalanceReport>(
    `/api/customers/${encodeURIComponent(customerId)}/balance`,
    { params: { currency }, signal },
  );
  return data;
};
