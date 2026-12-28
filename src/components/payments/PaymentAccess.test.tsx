import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PaymentAccess } from "@/components/payments/PaymentAccess";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

const employee = { employeeId: "e1", id: "u1", roles: ["ACCOUNTANT"], tenantKey: "tenant" };

const open = async (options: RenderWithRefineOptions, runtimeVerified?: boolean) => {
  const Form = vi.fn(() => <p>Form phiếu thu</p>);
  await renderWithRefine(<PaymentAccess action="create" runtimeVerified={runtimeVerified}><Form /></PaymentAccess>, options);
  return Form;
};

describe("PaymentAccess", () => {
  it("lệnh chưa được mở thì form không dựng nên không gọi API nào", async () => {
    const Form = await open({ identity: employee }, false);
    expect(screen.getByText("Đang chờ xác minh runtime backend")).toBeInTheDocument();
    expect(Form).not.toHaveBeenCalled();
  });

  it("không có quyền thì báo không được xem", async () => {
    const Form = await open({ denied: ["payments:create"], identity: employee });
    expect(await screen.findByRole("heading", { name: "Không có quyền truy cập" })).toBeInTheDocument();
    expect(Form).not.toHaveBeenCalled();
  });

  it("tài khoản chưa gắn nhân viên thì nói rõ; đủ điều kiện thì hiện form", async () => {
    const Form = await open({ identity: { ...employee, employeeId: undefined } });
    expect(await screen.findByText(/cần liên kết với nhân viên/)).toBeInTheDocument();
    expect(Form).not.toHaveBeenCalled();
  });

  it("đủ điều kiện thì hiện form", async () => {
    await open({ identity: employee });
    expect(await screen.findByText("Form phiếu thu")).toBeInTheDocument();
  });
});
