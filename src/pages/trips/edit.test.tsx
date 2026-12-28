import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { TripEdit } from "@/pages/trips/edit";
import { fillField, renderWithRefine } from "@/tests/fixtures/renderWithRefine";

const trip = {
  id: "trip-1",
  number: 205,
  version: 4,
  name: "Tuyến Hà Nội - Hải Phòng",
  status: "ACTIVE",
  totalDistance: 74.5645,
  truckId: "truck-1",
  truckNumber: "TRK-01",
};

vi.mock("@refinedev/antd", async (importOriginal) => {
  const { useForm: useAntdForm, ...rest } = await importOriginal<typeof import("@refinedev/antd")>();
  return { ...rest, useForm: (props: object) => useAntdForm({ ...props, id: "trip-1" }) };
});

const openTrip = async (override: Record<string, unknown> = {}) => {
  const record = { ...trip, ...override };
  const mocks = await renderWithRefine(<Routes><Route element={<TripEdit />} path="*" /></Routes>, {
    lists: { trips: [record], trucks: [{ id: "truck-1", number: "TRK-01", licensePlate: "51C-123.45" }] },
  });
  if (!override.status || (override.status !== "COMPLETED" && override.status !== "CANCELLED")) {
    await waitFor(() => expect(screen.getByLabelText(/Tên chuyến xe/)).toHaveValue(String(record.name)));
  }
  return mocks;
};
const save = () => fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

describe("TripEdit", () => {
  it("hiện km và gửi lại đúng số dặm, trạng thái, phiên bản khi chỉ đổi tên", async () => {
    const { update } = await openTrip();
    expect(screen.getByLabelText(/Tổng quãng đường dự kiến/)).toHaveValue("120");
    expect(screen.queryByText("Đơn hàng cần gắn vào chuyến")).not.toBeInTheDocument();

    fillField(/Tên chuyến xe/, "Tuyến Hà Nội - Quảng Ninh");
    save();

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0]?.[0]).toMatchObject({
      resource: "trips",
      id: "trip-1",
      variables: {
        name: "Tuyến Hà Nội - Quảng Ninh",
        status: "ACTIVE",
        totalDistance: 74.5645,
        truckId: "truck-1",
        expectedVersion: 4,
      },
    });
  });

  it("đổi quãng đường thì gửi số dặm mới", async () => {
    const { update } = await openTrip();
    fillField(/Tổng quãng đường dự kiến/, "160.9");
    save();
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0]?.[0].variables.totalDistance).toBeCloseTo(99.978, 2);
  });

  it.each(["COMPLETED", "CANCELLED"])("L-06: chuyến %s hiện lời giải thích khóa thay cho form", async (status) => {
    await openTrip({ status });
    expect(await screen.findByTestId("trip-locked-alert")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Xem chuyến xe|View trip/i })).toHaveAttribute("href", "/trips/show/trip-1");
    expect(screen.queryByRole("button", { name: "Lưu thay đổi" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Tên chuyến xe/)).not.toBeInTheDocument();
  });
});
