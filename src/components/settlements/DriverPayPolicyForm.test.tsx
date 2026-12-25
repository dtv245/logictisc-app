import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DriverPayPolicyModal } from "@/components/settlements/DriverPayPolicyModal";
import { fillField, renderWithRefine, submitPopup } from "@/tests/fixtures/renderWithRefine";
import type { DriverPayPolicyRequest, DriverPayPolicyView } from "@/types/drivers/driverPayPolicy.dto";

const previousPolicy: DriverPayPolicyView = {
  id: "pol-101",
  policyCode: "LUONG-01",
  name: "Lương tuyến miền Bắc",
  driverId: null,
  payMethod: "PER_MILE",
  perMileRate: 4828,
  perLoadRate: null,
  hourlyRate: null,
  dailyRate: null,
  flatRate: null,
  revenuePercentage: null,
  mileageBasis: "PLANNED_ALL_MILES",
  revenueBasis: null,
  detentionRate: 50000,
  detentionFreeMinutes: 120,
  detentionBlockMinutes: 15,
  layoverRate: 150000,
  stopPayRate: 25000,
  currency: "VND",
  effectiveFrom: "2026-01-01",
  effectiveTo: "2026-12-31",
  policyVersion: 1,
  active: true,
};

const drivers = [{ id: "driver-1", firstName: "Trần Văn", lastName: "Bình", email: "binh@congty.vn" }];

const renderPopup = async (props: { previousPolicy?: DriverPayPolicyView } = {}) => {
  const onSubmit = vi.fn<(request: DriverPayPolicyRequest) => Promise<boolean>>().mockResolvedValue(true);
  const onClose = vi.fn();
  await renderWithRefine(
    <DriverPayPolicyModal isSubmitting={false} onClose={onClose} onSubmit={onSubmit} open {...props} />,
    { lists: { drivers } },
  );
  return { onClose, onSubmit, popup: await screen.findByRole("dialog") };
};

const pickOption = async (label: string, option: string) => {
  fireEvent.mouseDown(screen.getByLabelText(label));
  fireEvent.click(await screen.findByText(option, { selector: ".ant-select-item-option-content" }));
};

const pickDate = (label: string, value: string) => {
  const input = screen.getByLabelText(label);
  fireEvent.mouseDown(input);
  fireEvent.change(input, { target: { value } });
  fireEvent.keyDown(input, { key: "Enter", code: "Enter" });
};

const fillIdentity = () => {
  fillField(/^Mã chính sách/, "LUONG-KM-2026");
  fillField(/^Tên chính sách/, "Lương đường dài");
};

describe("DriverPayPolicyForm", () => {
  it("nhập đơn giá theo km và gửi đơn giá theo dặm", async () => {
    const { onSubmit } = await renderPopup();

    fillIdentity();
    fillField(/^Đơn giá theo km/, "3.000");
    pickDate("Hiệu lực từ", "01/05/2026");
    submitPopup();

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      policyCode: "LUONG-KM-2026",
      driverId: null,
      payMethod: "PER_MILE",
      perMileRate: 4828.032,
      mileageBasis: "PLANNED_ALL_MILES",
      currency: "VND",
      effectiveFrom: "2026-05-01",
      effectiveTo: null,
    });
  });

  it("chọn tài xế từ danh sách thay cho gõ mã", async () => {
    const { onSubmit } = await renderPopup();

    fillIdentity();
    fillField(/^Đơn giá theo km/, "3000");
    pickDate("Hiệu lực từ", "01/05/2026");
    expect(screen.queryByLabelText("Tài xế")).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Tài xế cụ thể"));
    submitPopup();
    expect(await screen.findByText("Vui lòng chọn tài xế áp dụng chính sách")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await pickOption("Tài xế", "Trần Văn Bình (binh@congty.vn)");
    submitPopup();
    await waitFor(() => expect(onSubmit.mock.calls[0]?.[0].driverId).toBe("driver-1"));
  });

  it("lương theo doanh thu phải chọn rõ doanh thu nào", async () => {
    const { onSubmit } = await renderPopup();

    fillIdentity();
    pickDate("Hiệu lực từ", "01/05/2026");
    await pickOption("Phương thức tính", "Theo % doanh thu");
    fillField(/^Tỷ lệ doanh thu/, "27,5");
    submitPopup();
    expect(await screen.findByText("Vui lòng chọn doanh thu dùng để tính")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await pickOption("Doanh thu dùng để tính", "Hóa đơn chính");
    expect(await screen.findByText(/không tính hóa đơn nhập tay/)).toBeInTheDocument();
    submitPopup();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      payMethod: "PERCENT_REVENUE",
      perMileRate: null,
      revenuePercentage: 0.275,
      revenueBasis: "PRIMARY_INVOICE_REVENUE",
      mileageBasis: null,
    });
  });

  it("phiên bản mới giữ mã và đơn giá đang lưu, và phải bắt đầu sau phiên bản trước", async () => {
    const { onSubmit, popup } = await renderPopup({ previousPolicy });

    expect(screen.getByLabelText("Mã chính sách")).toBeDisabled();
    expect(screen.getByLabelText("Đơn giá theo km")).toHaveValue("2.999,98");
    expect(within(popup).getByText(/Phiên bản 1 có hiệu lực từ 01\/01\/2026/)).toBeInTheDocument();

    submitPopup();
    expect(await screen.findByText("Ngày bắt đầu hiệu lực là bắt buộc")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    pickDate("Hiệu lực từ", "01/06/2026");
    submitPopup();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      policyCode: "LUONG-01",
      perMileRate: 4828,
      detentionRate: 50000,
      effectiveFrom: "2026-06-01",
    });
  });

  it("hỏi trước khi bỏ dữ liệu đang nhập", async () => {
    const { onClose, popup } = await renderPopup();

    fillIdentity();
    fireEvent.click(within(popup).getByRole("button", { name: "Hủy" }));
    expect(await screen.findByText("Bỏ thay đổi?", { selector: ".ant-modal-confirm-title" })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});
