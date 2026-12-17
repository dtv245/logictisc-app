/** SPLIT-01: decision selection on the dispatch/approvals page. */
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDispatchApprovals } from "@/hooks/tms-flow/useDispatchApprovals";
import type { TmsApproval } from "@/types/tms-flow/tmsFlow.types";

const approval = (decisionId: string, loadId: string): TmsApproval =>
  ({ suggestion: { decisionId, loadId }, load: { id: loadId } }) as unknown as TmsApproval;

const approvals = [approval("d1", "L1"), approval("d2", "L2"), approval("d3", "L1")];

const render = (options: Partial<Parameters<typeof useDispatchApprovals>[0]> = {}) =>
  renderHook(() =>
    useDispatchApprovals({
      approvals,
      decisionParam: null,
      loadParam: null,
      focusedShipmentId: undefined,
      ...options,
    }),
  );

describe("useDispatchApprovals", () => {
  it("picks the first decision only when no decision or load is requested", () => {
    expect(render().result.current.selectedApproval?.suggestion.decisionId).toBe("d1");
    expect(render({ decisionParam: "d2" }).result.current.selectedApproval?.suggestion.decisionId).toBe("d2");
    expect(render({ loadParam: "L2" }).result.current.selectedApproval?.suggestion.decisionId).toBe("d2");
  });

  it("never falls back to another decision when the requested one is missing", () => {
    expect(render({ decisionParam: "gone" }).result.current.selectedApproval).toBeUndefined();
    expect(render({ loadParam: "L9" }).result.current.selectedApproval).toBeUndefined();
  });

  it("lists every decision of the focused load", () => {
    const { result } = render({ focusedShipmentId: "L1" });
    expect(result.current.focusApprovals.map((item) => item.suggestion.decisionId)).toEqual(["d1", "d3"]);
  });

  it("ticks single decisions, all decisions, and clears the selection", () => {
    const { result } = render();
    act(() => result.current.toggleDecision("d2", true));
    expect(result.current.selectedApprovals.map((item) => item.suggestion.decisionId)).toEqual(["d2"]);
    expect(result.current.isDecisionSelected("d2")).toBe(true);
    expect(result.current.allSelected).toBe(false);

    act(() => result.current.toggleAll(true));
    expect(result.current.allSelected).toBe(true);
    expect(result.current.selectedApprovals).toHaveLength(3);

    act(() => result.current.toggleDecision("d1", false));
    expect(result.current.selectedApprovals.map((item) => item.suggestion.decisionId)).toEqual(["d2", "d3"]);

    act(() => result.current.clearSelection());
    expect(result.current.selectedApprovals).toHaveLength(0);
  });
});
