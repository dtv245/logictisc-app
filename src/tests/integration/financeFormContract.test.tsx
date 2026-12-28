/** Chuẩn form dùng chung (C-01..C-16) trên các hộp nhập của phiếu thu, quyết toán và bảng lương. */
import type { CustomParams } from "@refinedev/core";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, vi } from "vitest";

import { PayPeriodCreateButton } from "@/components/crud/PayPeriodCreateButton";
import { PaymentCancelModal } from "@/components/payments/PaymentCancelModal";
import { CalculateSettlementModal } from "@/components/settlements/CalculateSettlementModal";
import { DriverPayPolicyModal } from "@/components/settlements/DriverPayPolicyModal";
import { SettlementReasonModal } from "@/components/settlements/SettlementReasonModal";
import { defineFormContractSuite } from "@/tests/fixtures/formContractSuite";
import { fillField, renderWithRefine } from "@/tests/fixtures/renderWithRefine";
import type { Payment } from "@/types/payments/payments.types";

vi.mock("@/api/drivers/driver-attendance.api", () => ({ driverAttendanceApi: { getOverview: vi.fn() } }));

const identity = { employeeId: "e1", id: "u1", roles: ["PAYROLL"], tenantKey: "tenant" };
const PERIOD = { endDate: "2026-12-15", id: "pp-1", periodCode: "2026-12", startDate: "2026-12-01", status: "OPEN" };
const submitSpy = vi.fn();
const onClose = vi.fn();

const input = (label: RegExp | string) => screen.getByLabelText(label) as HTMLInputElement;
const expectClosed = () => {
  if (onClose.mock.calls.length === 0) throw new Error("onClose not called");
};
const buttons = (dialog: HTMLElement, submit: string, cancel = "Hủy") => ({
  cancel: () => fireEvent.click(within(dialog).getByRole("button", { name: cancel })),
  submit: () => fireEvent.click(within(dialog).getByRole("button", { name: new RegExp(`${submit}$`) })),
});
const pick = async (label: string, option: string) => {
  fireEvent.mouseDown(input(label));
  fireEvent.click(await screen.findByText(option, { selector: ".ant-select-item-option-content" }));
};

beforeEach(() => {
  submitSpy.mockReset();
  onClose.mockReset();
});

defineFormContractSuite({
  name: "PayPeriodCreateButton",
  render: async () => {
    await renderWithRefine(<PayPeriodCreateButton />, {
      customs: { "/api/pay-periods": (options: CustomParams) => (options.method === "post" ? submitSpy(options) : [PERIOD]) },
      identity,
    });
    const trigger = await screen.findByRole("button", { name: "Mở kỳ lương" });
    await waitFor(() => {
      if (trigger.classList.contains("ant-btn-loading")) throw new Error("Chưa đọc xong các kỳ");
    });
    fireEvent.click(trigger);
    const dialog = await screen.findByRole("dialog");
    return {
      ...buttons(dialog, "Mở kỳ lương"),
      enterInputs: () => [input("Mã kỳ"), input("Ngày đầu kỳ"), input("Ngày trả lương")],
      expectClosed: () => {
        if (screen.queryByRole("dialog")) throw new Error("Hộp vẫn mở");
      },
      fillValid: () => fillField(/Mã kỳ/, "2026-12B"),
      skip: { empty: "Các ô bắt buộc đều được điền sẵn." },
      submitSpy,
    };
  },
});

defineFormContractSuite({
  name: "CalculateSettlementModal",
  render: async () => {
    await renderWithRefine(<CalculateSettlementModal onClose={onClose} onSuccess={vi.fn()} open />, {
      customs: { "/api/driver-settlements/calculate": submitSpy, "/api/pay-periods": [PERIOD] },
      identity,
      lists: { drivers: [{ firstName: "Trần Văn", id: "driver-1", lastName: "Bình" }] },
    });
    const dialog = await screen.findByRole("dialog");
    return {
      ...buttons(dialog, "Tính công"),
      emptyErrorPattern: /Chọn tài xế\./,
      enterInputs: () => [],
      expectClosed,
      fillValid: async () => {
        await pick("Tài xế", "Trần Văn Bình");
        await pick("Kỳ lương", "01/12/2026 đến 15/12/2026");
      },
      skip: { enterNoSubmit: "Chỉ có ô chọn; Enter trong ô chọn là để chọn dòng." },
      submitSpy,
    };
  },
});

defineFormContractSuite({
  name: "SettlementReasonModal",
  render: async () => {
    await renderWithRefine(
      <SettlementReasonModal
        action="reversal"
        actions={{ canExecute: () => true, error: null, execute: submitSpy, isPermitted: () => true, pending: false }}
        onClose={onClose}
        onDone={vi.fn()}
      />,
    );
    const dialog = await screen.findByRole("dialog");
    return {
      ...buttons(dialog, "Tạo bản đảo"),
      emptyErrorPattern: /Nhập lý do\./,
      enterInputs: () => [],
      expectClosed,
      fillValid: () => fillField(/Lý do đảo/, "Tính nhầm tài xế"),
      skip: { enterNoSubmit: "Chỉ có ô nhiều dòng; Enter là xuống dòng." },
      submitSpy,
    };
  },
});

defineFormContractSuite({
  name: "PaymentCancelModal",
  render: async () => {
    const payment = { amountAmount: 100, amountCurrency: "VND", id: "p1", invoiceNumber: 85, status: "PENDING" } as unknown as Payment;
    await renderWithRefine(<PaymentCancelModal isOpen onClose={onClose} payment={payment} />, {
      customs: { "/api/payments/p1/cancel": submitSpy },
      identity,
    });
    const dialog = await screen.findByRole("dialog");
    return {
      ...buttons(dialog, "Hủy phiếu", "Giữ lại"),
      emptyErrorPattern: /Nhập lý do hủy/,
      enterInputs: () => [],
      expectClosed,
      fillValid: () => fillField(/Lý do hủy/, "Ghi nhầm hóa đơn"),
      skip: { enterNoSubmit: "Chỉ có ô nhiều dòng; Enter là xuống dòng." },
      submitSpy,
    };
  },
});

defineFormContractSuite({
  name: "DriverPayPolicyModal",
  render: async () => {
    await renderWithRefine(<DriverPayPolicyModal isSubmitting={false} onClose={onClose} onSubmit={submitSpy} open />);
    const dialog = await screen.findByRole("dialog");
    return {
      cancel: () => fireEvent.click(within(dialog).getByRole("button", { name: "Hủy" })),
      emptyErrorPattern: /bắt buộc/,
      enterInputs: () => [input(/^Mã chính sách/), input(/^Đơn giá theo km/), input("Hiệu lực từ")],
      expectClosed,
      fillValid: () => {
        fillField(/^Mã chính sách/, "LUONG-KM");
        fillField(/^Tên chính sách/, "Lương đường dài");
        fillField(/^Đơn giá theo km/, "3.000");
        const from = input("Hiệu lực từ");
        fireEvent.mouseDown(from);
        fireEvent.change(from, { target: { value: "01/01/2027" } });
        fireEvent.keyDown(from, { code: "Enter", key: "Enter" });
      },
      makeDirty: () => fillField(/^Mã chính sách/, "LUONG-KM"),
      submit: () => fireEvent.click(dialog.querySelector(".resource-form-modal__submit-btn") as HTMLElement),
      submitSpy,
    };
  },
});
