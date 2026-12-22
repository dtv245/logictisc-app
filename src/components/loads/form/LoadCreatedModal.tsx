/**
 * Popup sau khi POST /api/loads thành công: tóm tắt Load vừa tạo và gợi ý bước tiếp theo.
 * Không ép người dùng chọn — "Đóng" giữ nguyên trang để tạo Load khác.
 */
import { useCan } from "@refinedev/core";
import { Alert, Button, Descriptions, Modal, Space, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";

import { loadShippingConfirmationPath, routes } from "@/constants/routes";
import type { LoadView } from "@/types/handoff.generated";
import { formatMoney } from "@/utils/formatters/money";
import { lbsToKg } from "@/utils/loads/loadUnits";

const when = (value?: string) => (value && dayjs(value).isValid() ? dayjs(value).format("DD/MM/YYYY HH:mm") : "—");

export interface LoadCreatedItemsNotice {
  type: "success" | "warning";
  message: string;
}

export function LoadCreatedModal({
  load,
  onClose,
  itemsNotice,
}: {
  load: (LoadView & { weightLbs?: number }) | null;
  onClose: () => void;
  /** Kết quả lưu dòng hàng ngay sau khi tạo Load (khi người dùng có nhập). */
  itemsNotice?: LoadCreatedItemsNotice | null;
}) {
  const navigate = useNavigate();
  const billingAccess = useCan({ resource: "invoices", action: "BILLING_GENERATE" });
  if (!load?.id) return null;
  const id = String(load.id);
  const detail = routes.resources.loads.show.replace(":id", encodeURIComponent(id));
  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <Modal
      open
      onCancel={onClose}
      title="Tạo lô hàng thành công"
      width={640}
      footer={
        <Space wrap>
          <Button onClick={onClose} data-testid="load-created-close">Đóng</Button>
          <Button onClick={() => go(detail)}>Xem chi tiết Load</Button>
          <Button onClick={() => go(routes.tmsFlow.dispatch)}>Chuyển đến điều phối</Button>
          {billingAccess.data?.can && (
            <Button onClick={() => go(`${detail}?tab=financial`)} data-testid="load-created-invoice">
              Lập hóa đơn
            </Button>
          )}
          <Button type="primary" onClick={() => go(loadShippingConfirmationPath(id))} data-testid="load-created-print">
            In phiếu xác nhận vận chuyển
          </Button>
        </Space>
      }
      data-testid="load-created-modal"
    >
      <Descriptions column={1} size="small" bordered>
        <Descriptions.Item label="Mã Load"><strong>#{load.number ?? "—"}</strong></Descriptions.Item>
        <Descriptions.Item label="Khách hàng">{load.customerName ?? "—"}</Descriptions.Item>
        <Descriptions.Item label="Tuyến">
          {load.originAddressCity ?? "—"} → {load.destinationAddressCity ?? "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Lấy / giao">
          {when(load.requestedPickupDate)} → {when(load.requestedDeliveryDate)}
        </Descriptions.Item>
        <Descriptions.Item label="Trọng lượng">
          {typeof load.weightLbs === "number" && load.weightLbs > 0 ? `${lbsToKg(load.weightLbs).toLocaleString("vi-VN")} kg` : "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Giá cước">
          {typeof load.deliveryCostAmount === "number"
            ? formatMoney(load.deliveryCostAmount, { locale: "vi-VN", currency: load.deliveryCostCurrency ?? "VND" })
            : "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Trạng thái"><Tag>{load.status ?? "—"}</Tag></Descriptions.Item>
      </Descriptions>
      {itemsNotice && (
        <Alert type={itemsNotice.type} showIcon message={itemsNotice.message} style={{ marginTop: 12 }} data-testid="load-created-items-notice" />
      )}
      <Typography.Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0 }}>
        Giá cước trên là giá tạm tính khi tạo Load. Hóa đơn chỉ được lập sau khi kế toán xác nhận giá (Rating) và quyết định thuế.
      </Typography.Paragraph>
    </Modal>
  );
}
