import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DriverCreateForm } from "@/components/drivers/DriverCreateForm";
import { ApiHttpError } from "@/lib/httpError";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

const api = vi.hoisted(() => ({ createRecord: vi.fn(), saveOperationalStatus: vi.fn(), saveProfile: vi.fn() }));
vi.mock("@/api/drivers/driver-profile.api", () => ({ driverProfileApi: api }));

const open = (options: RenderWithRefineOptions = {}) => renderWithRefine(<DriverCreateForm />, options);
const fill = (id: string, value: string) => fireEvent.change(document.getElementById(id) as HTMLElement, { target: { value } });
const fillDate = (id: string, value: string) => {
  const input = document.getElementById(id) as HTMLElement;
  fireEvent.mouseDown(input);
  fireEvent.change(input, { target: { value } });
  fireEvent.keyDown(input, { code: "Enter", key: "Enter" });
};
const fillDriver = () => {
  fill("fullName", "Huỳnh Tấn Phát");
  fill("phoneNumber", "0935 662 180");
  fill("email", "phat@vi-du.vn");
  fill("salaryAmount", "6000000");
};
const saveLater = () => fireEvent.click(screen.getByRole("button", { name: "Lưu hồ sơ, bổ sung sau" }));

describe("DriverCreateForm", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("chỉ nhập phần tối thiểu: tạo tài xế, ghi Hết ca, không gửi nhóm trống", async () => {
    const { create } = await open();
    expect(screen.getByRole("button", { name: "Lưu và cho nhận chuyến" })).toBeDisabled();
    fillDriver();
    saveLater();

    await waitFor(() => expect(api.saveOperationalStatus).toHaveBeenCalled());
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0].variables).toMatchObject({
      email: "phat@vi-du.vn", firstName: "Huỳnh Tấn", lastName: "Phát", phoneNumber: "0935 662 180",
      salaryAmount: 6_000_000, salaryCurrency: "VND", salaryType: "MONTHLY", status: "ACTIVE",
    });
    // Tài xế không được gán vai trò hệ thống.
    expect(create.mock.calls[0][0].variables.roleId).toBeUndefined();
    expect(api.saveOperationalStatus).toHaveBeenCalledWith("created-id", { availability: "OFF_DUTY", defaultVehicleId: undefined });
    expect(api.saveProfile).not.toHaveBeenCalled();
    expect(api.createRecord).not.toHaveBeenCalled();
  });

  it("một nhóm lỗi: báo đúng nhóm, giữ dữ liệu, lần lưu sau chỉ gửi phần chưa xong", async () => {
    api.saveProfile.mockRejectedValueOnce(
      new ApiHttpError({ code: "DRIVER_PROFILE_IDENTIFIER_CONFLICT", message: "Driver profile identifier already exists", requestId: null, statusCode: 409 }),
    );
    const { create } = await open();
    fillDriver();
    fill("groups_profile_nationalIdNumber", "079088004821");
    fill("groups_emergency-contacts_fullName", "Trần Thị Mai");
    fill("groups_emergency-contacts_relationship", "Vợ");
    fill("groups_emergency-contacts_phoneNumber", "0933 204 881");
    saveLater();

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText(/^Thông tin cá nhân: Đã có hồ sơ tài xế khác/)).toBeInTheDocument();
    expect(within(alert).getByRole("link", { name: "Mở hồ sơ" })).toHaveAttribute("href", "/drivers/show/created-id");
    expect(document.getElementById("groups_profile_nationalIdNumber")).toHaveValue("079088004821");
    expect(document.getElementById("fullName")).toBeDisabled();
    expect(api.saveOperationalStatus).not.toHaveBeenCalled();

    fill("groups_profile_nationalIdNumber", "079088004822");
    saveLater();
    await waitFor(() => expect(api.saveOperationalStatus).toHaveBeenCalled());
    expect(create).toHaveBeenCalledTimes(1);
    expect(api.createRecord).toHaveBeenCalledTimes(1);
    expect(api.saveProfile).toHaveBeenLastCalledWith("created-id", expect.objectContaining({ nationalIdNumber: "079088004822" }));
  });

  it("nhóm nhập dở thì đòi nhập đủ hoặc xóa trống, chưa gửi gì", async () => {
    const { create } = await open();
    fillDriver();
    fill("groups_licenses_licenseNumber", "790215004821");
    saveLater();

    expect(await screen.findByText("Nhập Hạng bằng, hoặc xóa trống các ô cùng nhóm để bổ sung sau.")).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it("đủ giấy tờ thì cho nhận chuyến và ghi tình trạng Sẵn sàng", async () => {
    await open({ denied: ["drivers:DRIVER_PAYROLL_PROFILE_VIEW"] });
    expect(screen.queryByLabelText("Số hợp đồng")).not.toBeInTheDocument();
    fillDriver();
    fireEvent.mouseDown(document.getElementById("groups_licenses_licenseClass") as HTMLElement);
    fireEvent.click(await screen.findByTitle("C, xe tải trên 7.500 kg"));
    fill("groups_licenses_licenseNumber", "790215004821");
    fillDate("groups_licenses_issuedDate", "14/08/2024");
    fillDate("groups_licenses_expiryDate", "14/08/2099");
    fillDate("groups_health-checks_checkedDate", "12/01/2026");
    fillDate("groups_health-checks_expiryDate", "12/01/2099");
    fill("groups_health-checks_facility", "Bệnh viện Thủ Đức");
    fireEvent.mouseDown(document.getElementById("groups_health-checks_conclusion") as HTMLElement);
    fireEvent.click(await screen.findByTitle("Đủ sức khỏe"));

    const button = screen.getByRole("button", { name: "Lưu và cho nhận chuyến" });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    await waitFor(() => expect(api.saveOperationalStatus).toHaveBeenCalledWith("created-id", expect.objectContaining({ availability: "AVAILABLE" })));
    expect(api.createRecord.mock.calls.map(([, section]) => section)).toEqual(["licenses", "health-checks"]);
  });
});
