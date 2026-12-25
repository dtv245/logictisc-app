import { describe, expect, it } from "vitest";
import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { BILLING_COMMANDS_RUNTIME_VERIFIED } from "@/api/invoices/billingCommands";
import { foundationResourcePageRoutes } from "@/resources/apiResources";
import { isPaymentEditable } from "@/utils/payments/paymentMutability";

describe("write actions verified against the real backend", () => {
  it("enables load, trip and truck edits and payment commands", () => {
    expect(getResourceCapabilities("loads").edit).toBe(true);
    expect(getResourceCapabilities("trips").edit).toBe(true);
    expect(getResourceCapabilities("trucks").edit).toBe(true);
    expect(getResourceCapabilities("payments")).toEqual({ create: true, delete: false, edit: true });
  });

  it("mounts the load edit page and keeps rated invoices off while they are blocked", () => {
    expect(foundationResourcePageRoutes.some((route) => route.path.startsWith("/loads") && route.action === "edit")).toBe(true);
    expect(BILLING_COMMANDS_RUNTIME_VERIFIED).toBe(false);
  });

  it.each([["PENDING", true], ["pending", true], ["CANCELLED", false], ["SETTLED", false], [undefined, false]])(
    "payment with status %s editable: %s",
    (status, editable) => expect(isPaymentEditable({ status })).toBe(editable),
  );
});
