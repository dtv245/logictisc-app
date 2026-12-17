/**
 * BIZ-04 (interim): the frontend copy of the settlement state machine must match the
 * backend until the API returns `allowedActions` per settlement. Source of truth:
 * logictics_api DriverPayEngine — transition() (CALCULATED→IN_REVIEW→APPROVED→LOCKED,
 * VALIDATION_REQUIRED→CALCULATED), requireValidation() and requireFinalizedParent().
 */
import { describe, expect, it } from "vitest";
import { SETTLEMENT_COMMAND_STATES } from "@/features/settlements/hooks/useSettlementActions";

describe("SETTLEMENT_COMMAND_STATES matches the backend DriverPayEngine", () => {
  it("allows each command only from the source states the backend accepts", () => {
    expect(SETTLEMENT_COMMAND_STATES).toEqual({
      submitReview: ["CALCULATED"],
      approve: ["IN_REVIEW"],
      lock: ["APPROVED"],
      resolveValidation: ["VALIDATION_REQUIRED"],
      requireValidation: ["CALCULATED", "VALIDATION_REQUIRED", "IN_REVIEW", "APPROVED"],
      adjustments: ["LOCKED", "PAYMENT_SCHEDULED", "PAID"],
      reversal: ["LOCKED", "PAYMENT_SCHEDULED", "PAID"],
    });
  });
});
