import { describe, expect, it } from "vitest";

import type { AiGap } from "@/types/ai/ai.types";
import type { Load } from "@/types/loads/load.types";
import { missingInfoCards } from "@/utils/loads/loadMissingInfo";

const load = { id: "a", weightLbs: 100, volumeCuft: 10 } as Load;
const gap = (ruleCode: string, severity = "WARNING"): AiGap => ({
  id: ruleCode, loadId: "a", ruleCode, severity, status: "OPEN", fieldName: null, question: "", proposedValue: null,
  askCount: 0, maxAsks: 3, createdAt: null,
});

describe("missingInfoCards", () => {
  it("đơn đủ thông tin thì không có mục nào", () => {
    expect(missingInfoCards(load, [])).toEqual([]);
  });

  it("trọng lượng, thể tích còn trống là mục nhắc, vì backend không chặn", () => {
    const cards = missingInfoCards({ ...load, weightLbs: undefined, volumeCuft: 0 }, []);
    expect(cards.map(({ key, isBlocking }) => [key, isBlocking])).toEqual([["weightKg", false], ["volumeM3", false]]);
  });

  it("hai luật cùng hỏi một ô thì chỉ mục đầu có ô nhập", () => {
    const cards = missingInfoCards(load, [gap("MISSING_PICKUP_SCHEDULE", "BLOCKING"), gap("INVALID_APPOINTMENT_WINDOW")]);
    expect(cards.map(({ fields }) => fields)).toEqual([["requestedPickupDate"], ["requestedDeliveryDate"]]);
    expect(cards[0].isBlocking).toBe(true);
  });

  it("luật sửa ở form đầy đủ thì không có ô nhập", () => {
    expect(missingInfoCards(load, [gap("MISSING_ORIGIN_ADDRESS", "BLOCKING")])[0].fields).toEqual([]);
  });
});
