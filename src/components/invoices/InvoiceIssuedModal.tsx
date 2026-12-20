/**
 * Popup sau khi phát hành hóa đơn nội bộ (billing issue).
 * Trung thực về hóa đơn điện tử: backend hiện chỉ đổi trạng thái hóa đơn, CHƯA gửi lên
 * nhà cung cấp HĐĐT (MISA meInvoice chưa được kết nối) — nên không hiển thị số/mã tra cứu giả.
 */
import { Alert, Button, Descriptions, Modal, Space } from "antd";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { routes } from "@/constants/routes";
import type { BillingInvoice } from "@/types/handoff.generated";
import { financialAmount } from "@/utils/formatters/financialDisplay";

export function InvoiceIssuedModal({ invoice, open, onClose }: { invoice: BillingInvoice | null; open: boolean; onClose: () => void }) {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const money = (value: number | undefined) => financialAmount(value, invoice?.currency ?? "", i18n.language);
  return (
    <Modal
      open={open && Boolean(invoice)}
      onCancel={onClose}
      title="Phát hành hóa đơn thành công"
      destroyOnClose
      data-testid="invoice-issued-modal"
      footer={
        <Space wrap>
          <Button onClick={onClose}>Đóng</Button>
          <Button type="primary" onClick={() => { onClose(); navigate(routes.resources.invoices.list); }}>
            Xem danh sách hóa đơn
          </Button>
        </Space>
      }
    >
      <Space direction="vertical" style={{ width: "100%" }}>
        <Descriptions bordered size="small" column={1} items={[
          { key: "id", label: "Mã hóa đơn", children: invoice?.invoiceId ?? "—" },
          { key: "status", label: "Trạng thái", children: invoice?.status ?? "—" },
          { key: "subtotal", label: "Tiền trước thuế", children: money(invoice?.subtotal) },
          { key: "tax", label: "Thuế", children: money(invoice?.tax) },
          { key: "total", label: "Tổng thanh toán", children: money(invoice?.total) },
        ]} />
        <Alert
          type="warning"
          showIcon
          data-testid="invoice-issued-einvoice-status"
          message="Chưa phát hành hóa đơn điện tử"
          description="Hệ thống chưa kết nối nhà cung cấp hóa đơn điện tử (MISA meInvoice). Hóa đơn này chỉ có hiệu lực nội bộ; chưa có số hóa đơn, mã tra cứu hay mã cơ quan thuế."
        />
      </Space>
    </Modal>
  );
}
