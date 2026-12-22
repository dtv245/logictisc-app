/**
 * Trang xem trước / in PHIẾU XÁC NHẬN VẬN CHUYỂN của một Load (ngoài layout chính để bản in sạch).
 * "Tải PDF" dùng hộp thoại in của trình duyệt (chọn "Lưu thành PDF") — không thêm thư viện PDF.
 */
import { useOne } from "@refinedev/core";
import { Alert, Button, Space, Spin, Typography } from "antd";
import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { ShippingConfirmationDocument } from "@/components/loads/ShippingConfirmationDocument";
import { useCurrentTenant } from "@/hooks/useCurrentTenant";
import { routes } from "@/constants/routes";
import type { CustomerView } from "@/types/handoff.generated";
import type { Load } from "@/types/loads/load.types";
import "@/components/loads/shipping-confirmation.scss";

export function ShippingConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { tenant } = useCurrentTenant();
  const loadQuery = useOne<Load>({ resource: "loads", id: id ?? "", queryOptions: { enabled: Boolean(id) } });
  const load = loadQuery.data?.data;
  const customerId = load?.customerId ? String(load.customerId) : "";
  const customerQuery = useOne<CustomerView>({
    resource: "customers",
    id: customerId,
    queryOptions: { enabled: Boolean(customerId) },
  });
  const printedAt = useMemo(() => new Date(), []);

  if (loadQuery.isError) {
    return <Alert type="error" showIcon message="Không tải được Load để in phiếu" action={<Button onClick={() => void loadQuery.refetch()}>Thử lại</Button>} />;
  }
  if (loadQuery.isLoading || !load) return <Spin style={{ display: "block", margin: 48 }} />;

  const detailPath = routes.resources.loads.show.replace(":id", encodeURIComponent(String(load.id)));
  return (
    <div className="shipping-confirmation-page">
      <div className="shipping-confirmation-page__toolbar">
        <Button onClick={() => navigate(detailPath)}>← Quay lại Load</Button>
        <Space wrap>
          <Typography.Text type="secondary">Tải PDF: bấm "In / Tải PDF" rồi chọn "Lưu thành PDF".</Typography.Text>
          <Button type="primary" onClick={() => window.print()} data-testid="shipping-confirmation-print">
            In / Tải PDF
          </Button>
        </Space>
      </div>
      {customerQuery.isError && <Alert type="warning" showIcon message="Không tải được thông tin khách hàng; phiếu hiển thị tên khách từ Load." style={{ maxWidth: "210mm", margin: "0 auto 12px" }} />}
      <ShippingConfirmationDocument
        load={load}
        customer={customerQuery.data?.data}
        carrierName={tenant?.tenantName ?? "Đơn vị vận tải"}
        printedAt={printedAt}
      />
    </div>
  );
}
