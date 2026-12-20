/**
 * Thông tin khách hàng đã có trong hệ thống (GET /api/customers/{id}), hiển thị chỉ-đọc khi
 * chọn khách cho Load để nhân viên không phải nhập lại. Cảnh báo trước các thiếu sót sẽ chặn
 * việc lập hóa đơn (mã số thuế, địa chỉ).
 */
import { useOne } from "@refinedev/core";
import { Alert, Descriptions, Skeleton } from "antd";

import type { CustomerContactFields } from "@/types/customers/customer.dto";
import type { CustomerView as GeneratedCustomerView } from "@/types/handoff.generated";

type CustomerView = GeneratedCustomerView & CustomerContactFields;

const joinAddress = (customer: CustomerView) =>
  [customer.addressLine1, customer.addressLine2, customer.addressCity, customer.addressState, customer.addressCountry]
    .filter((part) => typeof part === "string" && part.trim())
    .join(", ");

export function LoadCustomerCard({ customerId }: { customerId?: unknown }) {
  const id = typeof customerId === "string" && customerId ? customerId : undefined;
  const { data, isLoading, isError } = useOne<CustomerView>({
    resource: "customers",
    id: id ?? "",
    queryOptions: { enabled: Boolean(id) },
  });

  if (!id) return null;
  if (isLoading) return <Skeleton active paragraph={{ rows: 2 }} />;
  if (isError || !data?.data) {
    return <Alert type="warning" showIcon message="Không tải được thông tin khách hàng" />;
  }

  const customer = data.data;
  const address = joinAddress(customer);
  const missing = [
    !customer.taxId?.trim() && "mã số thuế",
    !address && "địa chỉ",
    !customer.phone?.trim() && !customer.email?.trim() && "thông tin liên hệ",
  ].filter(Boolean) as string[];

  return (
    <div data-testid="load-customer-card" style={{ marginBottom: 16 }}>
      <Descriptions size="small" bordered column={{ xs: 1, md: 2 }}>
        {customer.code && <Descriptions.Item label="Mã khách hàng">{customer.code}</Descriptions.Item>}
        {customer.contactName && (
          <Descriptions.Item label="Người liên hệ">
            {customer.contactPhone ? `${customer.contactName} · ${customer.contactPhone}` : customer.contactName}
          </Descriptions.Item>
        )}
        <Descriptions.Item label="Điện thoại">{customer.phone || "—"}</Descriptions.Item>
        <Descriptions.Item label="Email">{customer.email || "—"}</Descriptions.Item>
        <Descriptions.Item label="Mã số thuế">{customer.taxId || "—"}</Descriptions.Item>
        <Descriptions.Item label="Địa chỉ">{address || "—"}</Descriptions.Item>
        {customer.notes && <Descriptions.Item label="Ghi chú khách hàng" span={2}>{customer.notes}</Descriptions.Item>}
      </Descriptions>
      {missing.length > 0 && (
        <Alert
          style={{ marginTop: 8 }}
          type="info"
          showIcon
          message={`Khách hàng còn thiếu ${missing.join(", ")}. Vẫn tạo được Load, nhưng cần bổ sung trước khi lập hóa đơn.`}
        />
      )}
    </div>
  );
}
