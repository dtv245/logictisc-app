/** Nơi lấy mức thuế và bảo hiểm phải đúng như backend ghi lại, thiếu thì để trống. */
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PayrollRules } from "@/components/ui/PayrollRules";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";
import { readPayrollResolution } from "@/utils/payroll/payroll.snapshot";

describe("PayrollRules", () => {
  it.each([
    ["WORK_PAYROLL_OVERRIDE", "Set for this calculation"],
    ["EMPLOYEE_PROFILE", "Driver's payroll profile"],
    ["TENANT_DEFAULT", "Company default"],
  ])("nguồn %s hiện đúng tên", async (source, label) => {
    const snapshot = JSON.stringify({ jurisdictionResolution: { profileId: "profile-1", profileVersion: 2, source } });
    await renderFinance(
      <PayrollRules jurisdiction={{ countryCode: "SG", localityCode: null, subdivisionCode: null }} policyVersion={2} source={readPayrollResolution(snapshot)?.source} workerClassification="EMPLOYEE" />,
      async () => ({}),
    );
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByText("SG")).toBeInTheDocument();
    expect(screen.getByText("Version 2")).toBeInTheDocument();
    // Nước không chia tỉnh thì không hiện dòng tỉnh trống.
    expect(screen.queryByText("Province or region")).not.toBeInTheDocument();
  });

  it("thiếu vùng, nguồn và chính sách thì hiện gạch ngang", async () => {
    await renderFinance(<PayrollRules />, async () => ({}));
    expect(screen.getAllByText("—")).toHaveLength(4);
  });

  it("bản ghi cách tính thiếu hoặc hỏng thì không đoán nguồn", () => {
    for (const value of [null, "", "{invalid", "null", JSON.stringify({ jurisdictionResolution: { source: 0 } }), "{}"]) {
      expect(readPayrollResolution(value)).toBeUndefined();
    }
  });
});
