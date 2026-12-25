import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { LoadEdit } from "@/pages/loads/edit";
import { fillField, renderWithRefine } from "@/tests/fixtures/renderWithRefine";

/** Các trường mà PUT /api/loads ghi đè: thiếu trường nào là backend xóa trường đó. */
const stored = {
  name: "Hàng tiêu dùng HCM - Hà Nội",
  type: "FTL",
  status: "ASSIGNED",
  distance: 1069.0692,
  isInProximity: false,
  customerId: "customer-1",
  assignedTruckId: "truck-1",
  assignedDispatcherId: "employee-1",
  source: "EDI",
  requestedPickupDate: "2026-12-27T01:00:00Z",
  requestedDeliveryDate: "2026-12-29T03:00:00Z",
  notes: "Gọi trước 30 phút",
  isHazmat: true,
  hazmatClass: "3",
  unNumber: "UN1203",
  externalSourceProvider: "Cổng đặt hàng",
  externalSourceId: "PO-2026-0148",
  externalBrokerReference: "MG-7781",
  deliveryCostAmount: 21381380,
  deliveryCostCurrency: "VND",
  originAddressLine1: "12 Nguyễn Huệ",
  originAddressLine2: "Tầng 4",
  originAddressCity: "Quận 1",
  originAddressState: "Hồ Chí Minh",
  originAddressZipCode: "700000",
  originAddressCountry: "Việt Nam",
  originLocationLatitude: 10.774,
  originLocationLongitude: 106.7037,
  destinationAddressLine1: "5 Tràng Tiền",
  destinationAddressLine2: "Sảnh B",
  destinationAddressCity: "Hoàn Kiếm",
  destinationAddressState: "Hà Nội",
  destinationAddressZipCode: "100000",
  destinationAddressCountry: "Việt Nam",
  destinationLocationLatitude: 21.0245,
  destinationLocationLongitude: 105.8566,
  requestedPickupBusinessDate: "2026-12-27",
  weightLbs: 27557.7801,
  volumeCuft: 1172.4469,
};
const load = { id: "load-1", number: 48291, version: 6, customerName: "Minh Phát", ...stored };

vi.mock("@refinedev/antd", async (importOriginal) => {
  const { useForm: useAntdForm, ...rest } = await importOriginal<typeof import("@refinedev/antd")>();
  return { ...rest, useForm: (props: object) => useAntdForm({ ...props, id: "load-1" }) };
});

describe("LoadEdit gửi PUT", () => {
  it("chỉ đổi ghi chú thì mọi trường khác giữ nguyên giá trị đã lưu", async () => {
    const { update } = await renderWithRefine(<Routes><Route element={<LoadEdit />} path="*" /></Routes>, {
      lists: { loads: [load], customers: [{ id: "customer-1", name: "Minh Phát" }] },
    });
    await waitFor(() => expect(screen.getByLabelText(/Tên đơn hàng/)).toHaveValue(stored.name));

    fillField(/Ghi chú đơn hàng/, "Gọi trước 1 tiếng");
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    const { variables } = update.mock.calls[0]![0] as { variables: Record<string, unknown> };
    const { requestedPickupDate, requestedDeliveryDate, ...exact } = stored;
    expect(variables).toMatchObject({ ...exact, notes: "Gọi trước 1 tiếng", expectedVersion: 6 });
    expect(Date.parse(String(variables.requestedPickupDate))).toBe(Date.parse(requestedPickupDate));
    expect(Date.parse(String(variables.requestedDeliveryDate))).toBe(Date.parse(requestedDeliveryDate));
  });
});
