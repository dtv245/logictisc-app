/** Corrections keep immutable parent data, explicit currency/amounts and retry identity. */
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { CustomParams, DataProvider } from "@refinedev/core";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { CreateAdjustmentModal } from "@/components/settlements/CreateAdjustmentModal";
import { useSettlementActions } from "@/hooks/settlements/useSettlementActions";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";
import { settlement, settlementId } from "@/tests/fixtures/settlement";
import { ApiHttpError } from "@/lib/httpError";
vi.mock("@/hooks/auth/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-finance" } }) }));
function Probe({ onCreated = () => undefined }: { onCreated?: (id: string) => void }) {
  const actions = useSettlementActions({ ...settlement, status: "LOCKED" });
  const [open, setOpen] = useState(false);
  return <><button onClick={() => setOpen(true)} type="button">Open correction</button>
    <CreateAdjustmentModal actions={actions} currency="EUR" onClose={() => setOpen(false)} onCreated={onCreated} open={open} /></>;
}
const records: Record<string, object[]> = {
  loads: [{ id: "load-1043", number: 1043, name: "Rotterdam - Berlin" }],
  trips: [{ id: "trip-77", number: 77, name: "Night run" }],
};
const listRequest = (async ({ resource }) => ({ data: records[resource] ?? [], total: 1 })) as DataProvider["getList"];
async function fill(dialog: HTMLElement) {
  fireEvent.change(within(dialog).getByLabelText("Reason"), { target: { value: "Historical correction" } });
  fireEvent.mouseDown(within(dialog).getByLabelText("Line Class"));
  fireEvent.click(await screen.findByText("Deduction", { selector: ".ant-select-item-option-content" }));
  fireEvent.change(within(dialog).getByLabelText("Line Type"), { target: { value: "CORRECTION" } });
  fireEvent.change(within(dialog).getByLabelText("Description"), { target: { value: "Explicit correction line" } });
  fireEvent.change(within(dialog).getByLabelText("Amount"), { target: { value: "18.25" } });
}
describe("CreateAdjustmentModal", () => {
  it("requires reason and positive explicit amount without editing parent history", async () => {
    const request = vi.fn(async () => settlement);
    await renderFinance(<Probe />, request, { listRequest });
    fireEvent.click(await screen.findByRole("button", { name: "Open correction" }));
    const dialog = await screen.findByRole("dialog"); fireEvent.click(within(dialog).getByRole("button", { name: "Create Adjustment" }));
    expect(await within(dialog).findByText("Enter a reason within the allowed length.")).toBeInTheDocument(); expect(request).not.toHaveBeenCalled();
    await fill(dialog); fireEvent.change(within(dialog).getByLabelText("Amount"), { target: { value: "0" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create Adjustment" })); expect(await within(dialog).findByText("Enter an explicit positive amount.")).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled(); expect(settlement.lines?.[0]?.amount).toBe("25");
  });
  it("maps server fields, retains the retry key, preserves currency and links the new child", async () => {
    const childId = "55555555-5555-4555-8555-555555555555";
    const error = new ApiHttpError({ statusCode: 400, code: "VALIDATION_ERROR", message: "Correction invalid", requestId: "adjustment-request", fieldErrors: { "lines[0].amount": ["Amount needs verification"] } });
    const request = vi.fn<(options: CustomParams) => Promise<unknown>>().mockRejectedValueOnce(error).mockResolvedValueOnce({ ...settlement, id: childId, settlementType: "ADJUSTMENT", parentSettlementId: settlementId });
    const onCreated = vi.fn(); await renderFinance(<Probe onCreated={onCreated} />, request, { listRequest });
    fireEvent.click(await screen.findByRole("button", { name: "Open correction" })); const dialog = await screen.findByRole("dialog"); await fill(dialog);
    fireEvent.click(within(dialog).getByRole("button", { name: "Create Adjustment" })); expect(await within(dialog).findByText("Amount needs verification")).toBeInTheDocument();
    // Lỗi đã nằm dưới ô thì không lặp lại ở đầu hộp.
    expect(within(dialog).queryByTestId("modal-error-alert")).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Create Adjustment" }));
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(childId));
    expect(request).toHaveBeenCalledTimes(2);
    const first = request.mock.calls[0]?.[0]; const second = request.mock.calls[1]?.[0];
    expect(first?.url).toBe(`/api/driver-settlements/${settlementId}/adjustments`); expect(first?.method).toBe("post");
    expect(first?.payload).toEqual(second?.payload);
    expect(first?.payload).toEqual({ idempotencyKey: expect.any(String), reason: "Historical correction", lines: [{ lineClass: "DEDUCTION", lineType: "CORRECTION", description: "Explicit correction line", amount: "18.25" }] });
    expect(within(dialog).getByText(/original locked history remains immutable/)).toBeInTheDocument();
    expect(settlement.currency).toBe("EUR"); expect(settlement.settlementNet).toBe("811.01");
  });
  it("links the correction to a load and a trip picked from lists", async () => {
    const request = vi.fn<(options: CustomParams) => Promise<unknown>>().mockResolvedValue({ ...settlement, id: "55555555-5555-4555-8555-555555555555" });
    await renderFinance(<Probe />, request, { listRequest });
    fireEvent.click(await screen.findByRole("button", { name: "Open correction" })); const dialog = await screen.findByRole("dialog"); await fill(dialog);
    fireEvent.mouseDown(within(dialog).getByLabelText("Load")); fireEvent.click(await screen.findByText("#1043 · Rotterdam - Berlin"));
    fireEvent.mouseDown(within(dialog).getByLabelText("Trip")); fireEvent.click(await screen.findByText("#77 · Night run"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Create Adjustment" }));
    await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
    expect(request.mock.calls[0]?.[0].payload).toMatchObject({ lines: [{ amount: "18.25", loadId: "load-1043", tripId: "trip-77" }] });
  });
  it("hides the load and trip pickers from a role that cannot read those lists", async () => {
    const list = vi.fn(listRequest);
    await renderFinance(<Probe />, vi.fn(), { listRequest: list as typeof listRequest, role: "PAYROLL_MANAGER" });
    fireEvent.click(await screen.findByRole("button", { name: "Open correction" })); const dialog = await screen.findByRole("dialog");
    await within(dialog).findByLabelText("Reason");
    expect(within(dialog).queryByLabelText("Load")).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText("Trip")).not.toBeInTheDocument();
    expect(list).not.toHaveBeenCalled();
  });
});
