import { fireEvent, screen, within } from "@testing-library/react";
import { Route } from "react-router-dom";
import { beforeEach, vi } from "vitest";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { CustomerCreateModal } from "@/components/customers/CustomerCreateModal";
import { ShiftFormModal } from "@/components/drivers/attendance/ShiftDialogs";
import { DriverRecordDialog } from "@/components/drivers/profile/DriverRecordDialog";
import { InvoiceCreate } from "@/pages/invoices/create";
import { shiftFixture } from "@/tests/fixtures/driverRecords";
import { defineFormContractSuite } from "@/tests/fixtures/formContractSuite";
import {
  fillField,
  openButton,
  openPopup,
  renderWithRefine,
  submitPopup,
} from "@/tests/fixtures/renderWithRefine";

vi.mock("@/api/drivers/driver-profile.api", () => ({
  driverProfileApi: {
    createRecord: vi.fn(),
    deactivateRecord: vi.fn(),
    getSensitiveRecord: vi.fn(),
    listDocuments: vi.fn(),
    saveProfile: vi.fn(),
    updateRecord: vi.fn(),
  },
}));
vi.mock("@/hooks/drivers/useDriverDocuments", () => ({ useDriverDocuments: () => [] }));
vi.mock("@/api/drivers/driver-attendance.api", () => ({
  driverAttendanceApi: {
    createManualShift: vi.fn(),
    updateShift: vi.fn(),
    voidShift: vi.fn(),
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

defineFormContractSuite({
  name: "CustomerCreateModal",
  render: async () => {
    const { create } = await renderWithRefine(<CustomerCreateModal trigger={openButton} />);
    await openPopup();
    return {
      cancel: () => fireEvent.click(document.querySelector(".resource-form-modal__cancel-btn") as HTMLElement),
      emptyErrorPattern: /Nhập tên khách hàng/,
      enterInputs: () => [
        screen.getByLabelText(/Tên khách hàng/i) as HTMLInputElement,
        screen.getByLabelText(/Email nhận hóa đơn/i) as HTMLInputElement,
      ],
      expectClosed: () => {
        if (document.querySelector(".resource-form-modal__content")) {
          throw new Error("Modal still open");
        }
      },
      fillValid: () => {
        fillField(/Tên khách hàng/i, "Công ty Minh Long");
      },
      submit: () => submitPopup(),
      submitSpy: create,
    };
  },
});

defineFormContractSuite({
  name: "InvoiceCreate",
  render: async () => {
    const customer = { id: "c1", name: "Minh Phát", paymentTermsDays: 30 };
    const { create } = await renderWithRefine(<InvoiceCreate />, {
      at: { path: "/invoices/create", url: "/invoices/create" },
      lists: { customers: [customer], loads: [] },
      others: <Route element={<div data-testid="invoices-list-route">Danh sách hóa đơn</div>} path="/invoices" />,
    });
    return {
      cancel: () => fireEvent.click(screen.getByRole("button", { name: "Hủy" })),
      emptyErrorPattern: /Chọn khách hàng/,
      enterInputs: () => [
        screen.getByLabelText(/Trước thuế/) as HTMLInputElement,
        screen.getByLabelText(/Hạn trả/) as HTMLInputElement,
      ],
      expectClosed: () => {
        screen.getByTestId("invoices-list-route");
      },
      fillValid: async () => {
        fireEvent.mouseDown(screen.getByRole("combobox", { name: /Khách hàng/ }));
        fireEvent.click(await screen.findByTitle("Minh Phát"));
        fillField(/Trước thuế/, "1500000");
      },
      makeDirty: () => {
        fillField(/Trước thuế/, "500000");
      },
      submit: () => fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" })),
      submitSpy: create,
    };
  },
});

defineFormContractSuite({
  name: "DriverRecordDialog (emergency contact)",
  render: async () => {
    const onClose = vi.fn();
    await renderWithRefine(
      <DriverRecordDialog action={{ kind: "create", section: "emergency-contacts" }} driverId="driver-1" onClose={onClose} />,
    );
    const dialog = await screen.findByRole("dialog");
    return {
      cancel: () => fireEvent.click(within(dialog).getByRole("button", { name: "Hủy" })),
      emptyErrorPattern: /^Nhập/,
      enterInputs: () => [
        screen.getByLabelText(/Họ tên/) as HTMLInputElement,
        screen.getByLabelText(/điện thoại/) as HTMLInputElement,
      ],
      expectClosed: () => {
        if (onClose.mock.calls.length === 0) throw new Error("onClose not called");
      },
      fillValid: () => {
        fillField(/Họ tên/, "Trần Thị Mai");
        fillField(/Quan hệ/, "Vợ");
        fillField(/điện thoại/, "0933 204 881");
      },
      makeDirty: () => {
        fillField(/Họ tên/, "Trần Thị Mai");
      },
      submit: () => fireEvent.click(within(dialog).getByRole("button", { name: /Lưu$/ })),
      submitSpy: vi.mocked(driverProfileApi.createRecord),
    };
  },
});

defineFormContractSuite({
  name: "ShiftFormModal",
  render: async () => {
    const onClose = vi.fn();
    await renderWithRefine(
      <ShiftFormModal driverId="driver-1" onClose={onClose} open shift={shiftFixture()} />,
    );
    const dialog = await screen.findByRole("dialog");
    return {
      cancel: () => fireEvent.click(within(dialog).getByRole("button", { name: "Hủy" })),
      emptyErrorPattern: /Nhập lý do/,
      enterInputs: () => [
        screen.getByLabelText(/Giờ vào ca/) as HTMLInputElement,
        screen.getByLabelText(/nghỉ/i) as HTMLInputElement,
      ],
      expectClosed: () => {
        if (onClose.mock.calls.length === 0) throw new Error("onClose not called");
      },
      fillValid: () => {
        fillField(/Lý do/, "Điều chỉnh giờ ca làm");
      },
      submit: () => fireEvent.click(within(dialog).getByRole("button", { name: /Lưu$/ })),
      submitSpy: vi.mocked(driverAttendanceApi.updateShift),
    };
  },
});
