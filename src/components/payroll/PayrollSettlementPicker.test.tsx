import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PayrollSettlementPicker } from "@/components/payroll/PayrollSettlementPicker";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";
import { settlement } from "@/tests/fixtures/settlement";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";

const period = settlement.payPeriodId;
const row = (changes: Partial<DriverSettlementView>): DriverSettlementView => ({ ...settlement, currency: "USD", status: "LOCKED", ...changes });
const state = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock("@/hooks/payroll/usePayrollSettlements", () => ({ usePayrollSettlements: () => state.current }));

const Harness = ({ periodId = period }: { periodId?: string }) => {
  const [value, setValue] = useState<DriverSettlementView[]>([]);
  return <PayrollSettlementPicker currency="USD" onChange={setValue} payPeriodId={periodId} value={value} />;
};
const show = (changes: Record<string, unknown> = {}, periodId?: string) => {
  Object.assign(state.current, changes);
  return renderFinance(<Harness periodId={periodId} />, async () => []);
};

describe("chọn quyết toán tính lương", () => {
  beforeEach(() => {
    state.current = {
      allowed: true, checkingAccess: false, isError: false, isFetching: false, refetch: vi.fn(),
      data: {
        data: [row({ driverName: "An", id: "a", settlementNet: "12.34" }), row({ currency: "EUR", driverName: "Bình", id: "b", settlementNet: "5" }), row({ driverName: "Chi", id: "c", settlementNet: "0.1" })],
        meta: { pagination: { total: 3 } },
      },
    };
  });

  it("chỉ chọn được quyết toán cùng tiền tệ và cộng đúng các dòng đã chọn", async () => {
    await show();
    expect(screen.getByRole("checkbox", { name: "Select the settlement of Bình" })).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select the settlement of An" }));
    expect(screen.getByText(/1 settlement selected, \$12.34 in total/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select the settlement of Chi" }));
    expect(screen.getByText(/2 settlements selected, \$12.44 in total/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select the settlement of An" }));
    expect(screen.getByText(/1 settlement selected, \$0.10 in total/)).toBeInTheDocument();
  });

  it("chưa chọn kỳ, không có quyền, tải lỗi và kỳ chưa có quyết toán đều nói rõ", async () => {
    const first = await show({}, "");
    expect(screen.getByText("Choose a pay period to see its locked settlements.")).toBeInTheDocument();
    first.unmount();
    const hidden = await show({ allowed: false });
    expect(screen.getByText("Your account cannot view settlements.")).toBeInTheDocument();
    hidden.unmount();
    const failed = await show({ allowed: true, isError: true });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(state.current.refetch).toHaveBeenCalledTimes(1);
    failed.unmount();
    await show({ data: { data: [], meta: { pagination: { total: 0 } } }, isError: false });
    expect(screen.getByText("This period has no locked settlements yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open settlements" })).toHaveAttribute("href", "/settlements");
  });
});
