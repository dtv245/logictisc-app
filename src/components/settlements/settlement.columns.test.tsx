/** Cột của danh sách quyết toán: tên tài xế là link, khoản trừ có dấu trừ, số sang bảng lương in đậm. */
import { screen } from "@testing-library/react";
import { Table } from "antd";
import { describe, expect, it } from "vitest";

import { settlementColumns } from "@/components/settlements/settlement.columns";
import { useLocalizedColumns } from "@/hooks/crud/useLocalizedColumns";
import { renderWithRefine } from "@/tests/fixtures/renderWithRefine";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";

const SAMPLE: DriverSettlementView = {
  approvedAt: null, calculatedAt: "2026-12-16T03:00:00Z", currency: "USD", deductionAmount: 150, driverId: "d1", driverName: "Alex Driver",
  grossEarnings: 2500, id: "ds-001", lockedAt: null, payPeriodCode: "PP-2026-W40", payPeriodId: "pp-1", reimbursementAmount: 50,
  settlementNet: 2400, settlementNumber: "DS-1", settlementType: "ORIGINAL", status: "APPROVED",
};

const TableHarness = ({ data }: { data: DriverSettlementView[] }) => (
  <Table columns={useLocalizedColumns(settlementColumns)} dataSource={data} pagination={false} rowKey="id" />
);
const show = (values: Partial<DriverSettlementView> = {}) => renderWithRefine(<TableHarness data={[{ ...SAMPLE, ...values }]} />, { customs: { "/api/pay-periods": [] } });
const cellOf = (text: string) => screen.getByText(text).closest("td")!;

describe("cột của danh sách quyết toán", () => {
  it("tên tài xế là link tới trang quyết toán", async () => {
    await show();
    const link = screen.getByRole("link", { name: "Alex Driver" });
    expect(link).toHaveClass("table-number-link");
    expect(link).toHaveAttribute("href", "/settlements/ds-001");
  });

  it("tiền thẳng hàng bên phải, khoản trừ có dấu trừ, số sang bảng lương in đậm", async () => {
    await show();
    for (const text of ["2.500,00 US$", "-150,00 US$", "50,00 US$", "2.400,00 US$"]) {
      expect(cellOf(text)).toHaveClass("tabular-nums");
      expect(cellOf(text)).toHaveStyle({ textAlign: "right" });
    }
    expect(screen.getByText("2.400,00 US$").tagName).toBe("STRONG");
  });

  it("có nhãn trạng thái đúng màu và loại quyết toán", async () => {
    await show();
    expect(screen.getByRole("status")).toHaveTextContent("Đã duyệt");
    expect(screen.getByRole("status")).toHaveClass("status-tag--processing");
    expect(screen.getByText("Bản gốc")).toBeInTheDocument();
  });

  it("thiếu tên tài xế hoặc số tiền thì vẫn mở được và ghi gạch ngang", async () => {
    await show({ deductionAmount: null as unknown as number, driverName: null });
    expect(screen.getByRole("link", { name: "Tài xế chưa rõ tên" })).toHaveAttribute("href", "/settlements/ds-001");
    expect(cellOf("—")).toHaveClass("tabular-nums");
  });
});
