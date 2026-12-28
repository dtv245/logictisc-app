import { describe, expect, it } from "vitest";

import type { Invoice } from "@/types/invoices/invoice.types";
import type { Load } from "@/types/loads/load.types";
import { loadsToInvoice, summarizeCustomerLoads, uninvoicedLoads } from "@/utils/customers/customerActivity";

const now = new Date("2026-12-24T03:00:00Z");
const load = (id: string, values: Partial<Load>) => ({ deliveryCostAmount: 1_000_000, deliveryCostCurrency: "VND", id, number: 1, status: "OPEN", ...values }) as Load;

describe("summarizeCustomerLoads", () => {
  it("đơn trong tháng tính theo ngày giao, đơn hủy không tính, ngày mới đứng trước", () => {
    const { month, running } = summarizeCustomerLoads(
      [
        load("a", { requestedDeliveryDate: "2026-12-10T03:00:00Z" }),
        load("b", { deliveredAt: "2026-12-20T03:00:00Z", requestedDeliveryDate: "2026-11-30T03:00:00Z", status: "DELIVERED" }),
        load("c", { requestedDeliveryDate: "2026-11-15T03:00:00Z" }),
        load("d", { requestedDeliveryDate: "2026-12-12T03:00:00Z", status: "CANCELLED" }),
        load("e", { status: "DRAFT" }),
      ],
      now,
    );
    expect(month.map(({ id }) => id)).toEqual(["b", "a"]);
    expect(running.map(({ id }) => id)).toEqual(["a", "c"]);
  });

  it("đúng hẹn chỉ tính đơn đã giao trong 90 ngày và có ngày hẹn; chưa có đơn nào thì để trống", () => {
    const delivered = (id: string, deliveredAt: string, requestedDeliveryDate: string | null) =>
      load(id, { deliveredAt, requestedDeliveryDate, status: "DELIVERED" });
    expect(
      summarizeCustomerLoads(
        [
          delivered("dung", "2026-12-20T03:00:00Z", "2026-12-20T03:00:00Z"),
          delivered("tre", "2026-12-20T03:01:00Z", "2026-12-20T03:00:00Z"),
          delivered("tre2", "2026-12-19T09:00:00Z", "2026-12-19T03:00:00Z"),
          delivered("khong-hen", "2026-12-20T03:00:00Z", null),
          delivered("cu", "2026-08-01T03:00:00Z", "2026-08-02T03:00:00Z"),
        ],
        now,
      ).onTime,
    ).toBe(33);
    expect(summarizeCustomerLoads([load("a", {})], now).onTime).toBeNull();
  });

  it("nơi hay dùng gộp lấy và giao, bỏ địa chỉ trống", () => {
    const song = { originAddressCity: "Dĩ An", originAddressLine1: "Kho Sóng Thần", originAddressState: "Bình Dương" };
    const { places } = summarizeCustomerLoads(
      [
        load("a", { ...song, destinationAddressCity: "Vũng Tàu" }),
        load("b", song),
        load("c", { destinationAddressCity: "Dĩ An", destinationAddressLine1: "Kho Sóng Thần", destinationAddressState: "Bình Dương" }),
      ],
      now,
    );
    expect(places).toEqual([
      { city: "Dĩ An, Bình Dương", deliveries: 1, name: "Kho Sóng Thần", pickups: 2 },
      { city: "", deliveries: 1, name: "Vũng Tàu", pickups: 0 },
    ]);
  });
});

describe("uninvoicedLoads", () => {
  it("hóa đơn nháp chưa tính là đã phát hành; đơn chưa giao và loại tiền khác không cộng vào", () => {
    const loads = [
      load("a", { status: "DELIVERED" }),
      load("b", { status: "COMPLETED" }),
      load("c", { status: "DELIVERED" }),
      load("d", { status: "IN_TRANSIT" }),
      load("e", { deliveryCostCurrency: "USD", status: "DELIVERED" }),
    ];
    const invoices = [{ loadId: "a", status: "DRAFT" }, { loadId: "b", status: "issued" }] as Invoice[];
    expect(uninvoicedLoads(loads, invoices, "VND")).toEqual({ amount: 2_000_000, count: 2 });
    expect(loadsToInvoice(loads, invoices).map(({ id }) => id)).toEqual(["a", "c", "e"]);
  });
});
