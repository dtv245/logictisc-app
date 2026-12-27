import { describe, expect, it } from "vitest";

import { buildLoadProgress } from "@/utils/loads/loadProgress";

const statuses = (progress: ReturnType<typeof buildLoadProgress>) =>
  progress.kind === "active" ? progress.steps.map((step) => `${step.key}:${step.status}`) : [];

describe("buildLoadProgress", () => {
  it("a new load has only the creation step finished and dispatch in progress", () => {
    const progress = buildLoadProgress({ status: "OPEN" });
    expect(statuses(progress)).toEqual([
      "created:finish", "dispatched:process", "pickedUp:wait", "delivered:wait", "completed:wait",
    ]);
  });

  it("uses the recorded timestamps for each step", () => {
    const progress = buildLoadProgress({ status: "IN_TRANSIT", dispatchedAt: "2026-12-19T01:00:00Z", pickedUpAt: "2026-12-19T03:00:00Z" });
    expect(statuses(progress)).toEqual(["created:finish", "dispatched:finish", "pickedUp:finish", "delivered:process", "completed:wait"]);
    expect(progress.kind === "active" && progress.steps[2].at).toBe("2026-12-19T03:00:00Z");
  });

  it("only COMPLETED status finishes the last step; delivery alone does not", () => {
    const delivered = buildLoadProgress({ status: "DELIVERED", deliveredAt: "2026-12-20T01:00:00Z" });
    expect(statuses(delivered).slice(3)).toEqual(["delivered:finish", "completed:process"]);
    const completed = buildLoadProgress({ status: "COMPLETED", deliveredAt: "2026-12-20T01:00:00Z" });
    expect(statuses(completed).every((entry) => entry.endsWith(":finish"))).toBe(true);
  });

  it("shows a cancelled load separately instead of a normal progress", () => {
    expect(buildLoadProgress({ status: "DISPATCHED", cancelledAt: "2026-12-19T05:00:00Z" })).toEqual({
      kind: "cancelled", cancelledAt: "2026-12-19T05:00:00Z",
    });
    expect(buildLoadProgress({ status: "cancelled" })).toEqual({ kind: "cancelled", cancelledAt: null });
  });
});
