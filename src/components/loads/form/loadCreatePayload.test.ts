import { describe, expect, it } from "vitest";

import { buildLoadCreatePayload, resolveLoadPricing } from "@/components/loads/form/loadCreatePayload";
import { restoreLoadDraftValues, serializeLoadDraft } from "@/hooks/loads/useLoadDraft";
import dayjs from "dayjs";

const base = {
  name: "Lô A",
  type: "STANDARD",
  status: "draft",
  distanceKm: 160.9344,
  weightKg: 1000,
  volumeM3: 1,
  deliveryCostAmount: 2000000,
  deliveryCostCurrency: "VND",
};

describe("buildLoadCreatePayload", () => {
  it("sends backend units and the quote provenance, never form-only fields", () => {
    const payload = buildLoadCreatePayload({
      ...base,
      pricingQuote: { inputHash: "in", resultHash: "res", pricingDate: "2026-12-20" },
    });
    expect(payload).toMatchObject({
      distance: 100,
      weightLbs: 2204.62,
      volumeCuft: 35.31,
      deliveryCostAmount: 2000000,
      pricing: { source: "QUOTE", quoteResultHash: "res", quoteInputHash: "in", pricingDate: "2026-12-20" },
    });
    for (const field of ["distanceKm", "weightKg", "volumeM3", "pricingQuote", "priceOverrideReason"]) {
      expect(payload).not.toHaveProperty(field);
    }
  });

  it("marks a manual price with its reason, ignoring any quote", () => {
    expect(
      resolveLoadPricing({
        priceOverrideReason: "  Giá hợp đồng ",
        requestedPickupDate: "2026-12-20T03:00:00",
        pricingQuote: { inputHash: "a", resultHash: "b" },
      }),
    ).toEqual({ source: "MANUAL", reason: "Giá hợp đồng", pricingDate: "2026-12-20" });
  });

  it("sends no provenance when neither a quote nor a reason exists", () => {
    expect(buildLoadCreatePayload(base)).not.toHaveProperty("pricing");
  });
});

describe("load draft", () => {
  it("never stores the price or quote and restores dates as dayjs", () => {
    const draft = serializeLoadDraft(
      { ...base, requestedPickupDate: dayjs("2026-12-20T08:00:00Z"), pricingQuote: { resultHash: "x" }, priceOverrideReason: "r" },
      new Date("2026-12-19T00:00:00Z"),
    );
    expect(draft.savedAt).toBe("2026-12-19T00:00:00.000Z");
    expect(draft.values).not.toHaveProperty("deliveryCostAmount");
    expect(draft.values).not.toHaveProperty("pricingQuote");
    expect(draft.values).not.toHaveProperty("priceOverrideReason");
    expect(draft.values.requestedPickupDate).toBe("2026-12-20T08:00:00.000Z");
    const restored = restoreLoadDraftValues(draft);
    expect(dayjs.isDayjs(restored.requestedPickupDate)).toBe(true);
    expect(restored.weightKg).toBe(1000);
  });
});
