/** The backend answers a stale edit with 409 VERSION_CONFLICT; Refine then refetches the record behind the form. */
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { TripEdit } from "@/pages/trips/edit";
import { fillField, renderWithRefine } from "@/tests/fixtures/renderWithRefine";

vi.mock("@refinedev/antd", async (importOriginal) => {
  const { useForm: useAntdForm, ...rest } = await importOriginal<typeof import("@refinedev/antd")>();
  return { ...rest, useForm: (props: object) => useAntdForm({ ...props, id: "trip-1" }) };
});

const original = { id: "trip-1", name: "Chuyến sáng", number: 5001, status: "PLANNED", totalDistance: 100, truckId: null, version: 1 };

async function openTrip() {
  const trips: Record<string, unknown>[] = [{ ...original }];
  const sent: Record<string, unknown>[] = [];
  const mocks = await renderWithRefine(<Routes><Route element={<TripEdit />} path="*" /></Routes>, { lists: { trips } });
  mocks.update.mockImplementation(async ({ variables }) => {
    sent.push(variables);
    if (variables.expectedVersion !== trips[0].version) {
      throw new ApiHttpError({ code: "VERSION_CONFLICT", message: "The record changed since it was read.", requestId: null, statusCode: 409 });
    }
    const { expectedVersion, ...values } = variables;
    trips[0] = { ...trips[0], ...values, version: Number(expectedVersion) + 1 };
    return { data: trips[0] as { id: string } };
  });
  await waitFor(() => expect(nameInput()).toHaveValue("Chuyến sáng"));
  return {
    current: () => trips[0],
    otherUserSaves: (change: object) => { trips[0] = { ...trips[0], ...change, version: Number(trips[0].version) + 1 }; },
    sent,
  };
}

const nameInput = () => screen.getByLabelText(/Tên chuyến xe/);
const distanceInput = () => screen.getByLabelText(/Tổng quãng đường dự kiến/);
const type = (value: string) => fillField(/Tên chuyến xe/, value);
const save = async () => {
  const button = screen.getByRole("button", { name: "Lưu thay đổi" });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
};

describe("sửa bản ghi mà người khác vừa đổi", () => {
  it("giữ bản nháp, không tự gửi lại với phiên bản mới, rồi lấy được giá trị trên máy chủ", async () => {
    const api = await openTrip();
    api.otherUserSaves({ totalDistance: 777 });
    type("Bản nháp của tôi");
    await save();
    await screen.findByRole("button", { name: "So sánh dữ liệu hiện tại" });
    expect(nameInput()).toHaveValue("Bản nháp của tôi");

    await save();
    await waitFor(() => expect(api.sent).toHaveLength(2));
    expect(api.sent.map((body) => body.expectedVersion)).toEqual([1, 1]);
    expect(api.current().totalDistance).toBe(777);

    fireEvent.click(await screen.findByRole("button", { name: "So sánh dữ liệu hiện tại" }));
    fireEvent.click(await screen.findByRole("button", { name: "Bỏ bản nháp và dùng dữ liệu hiện tại trên server" }));
    expect(nameInput()).toHaveValue("Chuyến sáng");
    // 777 dặm trên máy chủ, form hiện km.
    expect(distanceInput()).toHaveValue("1.250,5");

    type("Tên cuối cùng");
    await save();
    await waitFor(() => expect(api.current()).toMatchObject({ name: "Tên cuối cùng", version: 3 }));
    expect(Number(api.current().totalDistance)).toBeCloseTo(777, 0);
  });

  it("C-13: chọn Giữ bản của tôi thì nhận phiên bản mới của máy chủ mà vẫn giữ bản nháp để xem lại rồi lưu", async () => {
    const api = await openTrip();
    api.otherUserSaves({ totalDistance: 888 });
    type("Bản nháp giữ lại");
    await save();

    fireEvent.click(await screen.findByRole("button", { name: "So sánh dữ liệu hiện tại" }));
    fireEvent.click(await screen.findByRole("button", { name: "Giữ bản của tôi" }));
    expect(nameInput()).toHaveValue("Bản nháp giữ lại");

    await save();
    await waitFor(() => expect(api.current()).toMatchObject({ name: "Bản nháp giữ lại", version: 3 }));
  });
});
