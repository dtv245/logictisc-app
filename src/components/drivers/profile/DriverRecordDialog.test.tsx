import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { DriverRecordDialog } from "@/components/drivers/profile/DriverRecordDialog";
import { ApiHttpError } from "@/lib/httpError";
import { fillField, renderWithRefine } from "@/tests/fixtures/renderWithRefine";
import type { DriverRecordAction } from "@/types/drivers/driverRecordAction.types";

vi.mock("@/api/drivers/driver-profile.api", () => ({
  driverProfileApi: {
    createRecord: vi.fn(), deactivateRecord: vi.fn(), getSensitiveRecord: vi.fn(), listDocuments: vi.fn(), saveProfile: vi.fn(), updateRecord: vi.fn(),
  },
}));
vi.mock("@/hooks/drivers/useDriverDocuments", () => ({ useDriverDocuments: () => [] }));

const license = {
  active: true, backImageDocumentId: "anh-sau", documentId: "tep-1", endorsements: null, expiryDate: "2029-08-14T00:00:00+07:00",
  frontImageDocumentId: "anh-truoc", id: "bang-1", issuedDate: "2019-08-14T00:00:00+07:00", issuedPlace: "Sở GTVT", issuingCountry: "VN",
  issuingRegion: null, licenseClass: "C", licenseNumber: "****4821", medicalCertificateExpiryDate: null, remainingPoints: 12,
};

const show = async (action: DriverRecordAction) => {
  const onClose = vi.fn();
  await renderWithRefine(<DriverRecordDialog action={action} driverId="driver-1" onClose={onClose} />);
  return onClose;
};
const save = () => fireEvent.click(screen.getByRole("button", { name: "Lưu" }));

describe("DriverRecordDialog", () => {
  beforeEach(() => vi.resetAllMocks());

  it("sửa bằng lái: gửi lại ảnh đang lưu và không ghi đè số bằng bằng chuỗi đã che", async () => {
    const onClose = await show({ kind: "edit", record: license, section: "licenses" });
    fireEvent.mouseDown(screen.getByRole("combobox", { name: /Hạng bằng/ }));
    fireEvent.click(await screen.findByTitle("FC, bằng cũ của xe đầu kéo"));
    save();

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(driverProfileApi.updateRecord).toHaveBeenCalledWith("driver-1", "licenses", "bang-1", {
      active: true, backImageDocumentId: "anh-sau", documentId: "tep-1", endorsements: null, expiryDate: "2029-08-14T00:00:00+07:00",
      frontImageDocumentId: "anh-truoc", issuedDate: "2019-08-14T00:00:00+07:00", issuedPlace: "Sở GTVT", issuingCountry: "VN",
      issuingRegion: null, licenseClass: "FC", licenseNumber: null, medicalCertificateExpiryDate: null, remainingPoints: 12,
    });
  });

  it("sửa thông tin cá nhân: gửi lại ảnh đại diện không hiện trên form", async () => {
    await show({ kind: "edit", record: { avatarUrl: "https://example.invalid/a.png", nationality: "Việt Nam" }, section: "profile" });
    fillField(/Nguyên quán/, "Long An");
    save();

    await waitFor(() => expect(driverProfileApi.saveProfile).toHaveBeenCalledWith("driver-1", expect.objectContaining({
      avatarUrl: "https://example.invalid/a.png", hometown: "Long An", nationality: "Việt Nam",
    })));
  });

  it("thiếu ô bắt buộc thì không gửi", async () => {
    await show({ kind: "create", section: "emergency-contacts" });
    save();
    expect(await screen.findAllByText(/^Nhập/)).not.toHaveLength(0);
    expect(driverProfileApi.createRecord).not.toHaveBeenCalled();
  });

  it("lưu lỗi thì giữ cửa sổ mở, còn nguyên phần đã nhập", async () => {
    vi.mocked(driverProfileApi.createRecord).mockRejectedValue(
      new ApiHttpError({ code: "INTERNAL_ERROR", message: "", requestId: null, statusCode: 500 }),
    );
    const onClose = await show({ kind: "create", section: "emergency-contacts" });
    fillField(/Họ tên/, "Trần Thị Mai");
    fillField(/Quan hệ/, "Vợ");
    fillField(/điện thoại/, "0933 204 881");
    save();

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/Họ tên/)).toHaveValue("Trần Thị Mai");
  });

  it("ngưng dùng thì hỏi lại trước khi gửi", async () => {
    await show({ kind: "deactivate", record: license, section: "licenses" });
    expect(driverProfileApi.deactivateRecord).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Ngưng dùng" }));
    await waitFor(() => expect(driverProfileApi.deactivateRecord).toHaveBeenCalledWith("driver-1", "licenses", "bang-1"));
  });

  it("số đầy đủ chỉ tải khi mở ngăn riêng", async () => {
    vi.mocked(driverProfileApi.getSensitiveRecord).mockResolvedValue({ ...license, licenseNumber: "790190004821" } as never);
    await show({ kind: "sensitive", record: license, section: "licenses" });

    expect(await screen.findByText("790190004821")).toBeInTheDocument();
    expect(driverProfileApi.getSensitiveRecord).toHaveBeenCalledWith("driver-1", "licenses", "bang-1", expect.any(AbortSignal));
  });

  it("L-10: hạng bằng lái là Select có tìm kiếm (không tự đổi C thành C1) và vẫn hiện được hạng cũ ngoài danh sách", async () => {
    await show({ kind: "edit", record: { ...license, licenseClass: "B2" }, section: "licenses" });
    const combobox = screen.getByRole("combobox", { name: /Hạng bằng/ });
    // Hạng cũ B2 ngoài danh sách vẫn hiện trong ô chọn (ant-select-selection-item của Select).
    expect(screen.getByTitle("B2")).toBeInTheDocument();
    fireEvent.mouseDown(combobox);
    fireEvent.change(combobox, { target: { value: "C" } });
    expect(document.querySelector(".ant-select-item-option-active")).toBeNull();
  });

  it("L-11: đóng ngay khi chưa nhập gì", async () => {
    const cleanClose = await show({ kind: "create", section: "emergency-contacts" });
    fireEvent.click(screen.getByRole("button", { name: "Hủy" }));
    expect(cleanClose).toHaveBeenCalledTimes(1);
  });

  it("L-11: hỏi trước khi đóng khi đã nhập dở", async () => {
    const dirtyClose = await show({ kind: "create", section: "emergency-contacts" });
    fillField(/Họ tên/, "Nguyễn Văn An");
    fireEvent.click(screen.getByRole("button", { name: "Hủy" }));
    expect(await screen.findByText("Thay đổi bạn vừa nhập chưa được lưu. Đóng lại thì sẽ mất.")).toBeInTheDocument();
    expect(dirtyClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Bỏ thay đổi" }));
    await waitFor(() => expect(dirtyClose).toHaveBeenCalledTimes(1));
  });
});
