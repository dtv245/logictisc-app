/** Khách của đơn; không đọc được thì phần liên hệ để trống, không báo lỗi. */
import { useOne } from "@refinedev/core";

import type { CustomerView } from "@/types/handoff.generated";
import type { Load } from "@/types/loads/load.types";

export const useLoadCustomer = ({ customerId }: Pick<Load, "customerId">) => {
  const customer = useOne<CustomerView>({
    id: customerId,
    queryOptions: { enabled: Boolean(customerId) },
    resource: "customers",
    errorNotification: false,
  }).data?.data;

  return {
    contactName: customer?.contactName,
    name: customer?.name,
    notes: customer?.notes,
    phone: customer?.contactPhone || customer?.phone,
    taxId: customer?.taxId,
  };
};
