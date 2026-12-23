import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DriverCreateModal } from "@/components/drivers/DriverCreateModal";
import { fillField, openButton, openPopup, renderWithRefine, submitPopup } from "@/tests/fixtures/renderWithRefine";

describe("DriverCreateModal", () => {
  it("không hiển thị roleId (theo driverMutationContract) và gửi đúng payload", async () => {
    const { create } = await renderWithRefine(<DriverCreateModal trigger={openButton} />);

    await openPopup();
    await waitFor(() => expect(screen.getByText("Hồ sơ tài xế")).toBeInTheDocument());
    expect(screen.queryByText(/Vai trò hệ thống/i)).not.toBeInTheDocument();

    fillField(/Họ và tên đệm/i, "Trần");
    fillField(/Tên tài xế/i, "Bình");
    fillField(/Email tài xế/i, "binh.tran@company.com");
    fillField(/Đơn giá theo km/i, "3000");
    submitPopup();

    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    const { resource, variables } = create.mock.calls[0][0];
    expect(resource).toBe("drivers");
    expect(variables).toMatchObject({
      firstName: "Trần",
      lastName: "Bình",
      email: "binh.tran@company.com",
      status: "ACTIVE",
      salaryType: "PER_MILE",
      // 3.000 đ/km gửi thành tiền trên một dặm.
      salaryAmount: 4828.03,
      salaryCurrency: "VND",
    });
    expect(variables.roleId).toBeUndefined();
  });
});
