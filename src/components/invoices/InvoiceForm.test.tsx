import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Form } from "antd";
import { describe, expect, it, vi } from "vitest";

import { InvoiceForm } from "@/components/invoices/InvoiceForm";
import { fillField, renderWithRefine } from "@/tests/fixtures/renderWithRefine";

const record = {
  id: "inv-1",
  number: 5001,
  type: "FREIGHT",
  status: "DRAFT",
  dueDate: "2026-12-31T00:00:00",
  subtotalAmount: 2000000,
  subtotalCurrency: "VND",
  taxTotalAmount: 160000,
  taxTotalCurrency: "VND",
  totalAmount: 2160000,
  totalCurrency: "VND",
};

const EditHarness = ({ onFinish }: { onFinish: (values: Record<string, unknown>) => void }) => {
  const [form] = Form.useForm();
  return (
    <InvoiceForm
      form={form}
      initialValues={record}
      isEdit
      onFinish={onFinish}
      saveButtonProps={{ onClick: () => form.submit() }}
    />
  );
};

describe("InvoiceForm khi sửa", () => {
  it("hiện loại hóa đơn, ngày và số tiền theo cách viết tiếng Việt", async () => {
    await renderWithRefine(<EditHarness onFinish={vi.fn()} />);

    expect(screen.getByText("Hóa đơn cước vận chuyển")).toBeInTheDocument();
    expect(screen.getByLabelText(/Hạn thanh toán/i)).toHaveValue("31/12/2026");
    expect(screen.getByLabelText(/Tiền trước thuế/i)).toHaveValue("2.000.000");
    await waitFor(() => expect(screen.getByLabelText(/Tổng cộng/i)).toHaveValue("2.160.000"));
  });

  it("sửa tiền thuế thì gửi tổng mới", async () => {
    const onFinish = vi.fn();
    await renderWithRefine(<EditHarness onFinish={onFinish} />);

    fillField(/Tiền thuế/i, "200000");
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0][0]).toMatchObject({
      type: "FREIGHT",
      taxTotalAmount: 200000,
      totalAmount: 2200000,
      totalCurrency: "VND",
    });
  });
});
