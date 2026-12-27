import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DriverTripSourceContext, type DriverTripSource } from "@/hooks/driver-trip/driverTripSource";
import { DriverStopPage } from "@/pages/driver-trip/DriverStopPage";
import { DriverTripHome } from "@/pages/driver-trip/DriverTripHome";
import { DriverTripRoot } from "@/pages/driver-trip/DriverTripRoot";
import { renderWithRefine } from "@/tests/fixtures/renderWithRefine";
import type { DriverAction, DriverTrip } from "@/types/driver-trip/driverTrip.types";
import { applyDriverAction } from "@/utils/driver-trip/driverTrip";

import { createDriverTrip } from "../../../e2e/fixtures/driverTripSample";

const createSource = (start: DriverTrip) => {
  let trip = start;
  const send = vi.fn(async (_token: string, action: DriverAction) => {
    trip = applyDriverAction(trip, action);
  });
  return {
    checkProof: vi.fn(async () => ({ hasSignature: true, isReadable: true })),
    load: vi.fn(async () => trip),
    send,
  } satisfies DriverTripSource;
};

const open = (source: DriverTripSource | null, url = "/t/abc") =>
  renderWithRefine(
    <DriverTripSourceContext.Provider value={source}>
      <Routes>
        <Route element={<DriverTripRoot />}>
          <Route element={<DriverTripHome />} index />
          <Route element={<DriverStopPage />} path="stops/:stopId" />
        </Route>
      </Routes>
    </DriverTripSourceContext.Provider>,
    { at: { path: "/t/:token/*", url } },
  );

/** Điện thoại đang đứng ở đây. */
const standAt = (latitude: number, longitude: number) =>
  vi.stubGlobal("navigator", Object.assign(Object.create(navigator) as Navigator, {
    geolocation: { getCurrentPosition: (done: PositionCallback) => done({ coords: { latitude, longitude } } as GeolocationPosition) },
  }));
/** Tên so theo phần chữ, vì nút vừa hết xoay còn giữ biểu tượng chờ trong jsdom. */
const press = async (name: string) => fireEvent.click(await screen.findByRole("button", { name: new RegExp(name) }));

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["Date", "setTimeout", "clearTimeout"] });
  vi.setSystemTime(new Date().setHours(13, 0, 0, 0));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("mở link chuyến", () => {
  it("chưa có API thì nói chưa kết nối", async () => {
    await open(null);
    expect(await screen.findByText("Chưa kết nối")).toBeVisible();
  });

  it("link sai hoặc hết hạn thì không mời thử lại", async () => {
    const source = createSource(createDriverTrip());
    source.load.mockRejectedValue(Object.assign(new Error("gone"), { statusCode: 404 }));
    await open(source);
    expect(await screen.findByText("Link không dùng được nữa")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Thử lại" })).toBeNull();
  });

  it("máy chủ lỗi thì thử lại được", async () => {
    const source = createSource(createDriverTrip());
    source.load.mockRejectedValueOnce(new Error("down"));
    await open(source);
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Chào anh An")).toBeVisible();
  });
});

describe("chuyến hôm nay", () => {
  it("hiện quãng đường, số kiện, tạm ứng và các điểm dừng theo giờ", async () => {
    await open(createSource(createDriverTrip()));
    expect(await screen.findByText("CX-0312, Dĩ An đến Cần Thơ")).toBeVisible();
    expect(screen.getByText("191 km")).toBeVisible();
    expect(screen.getByText("8 kiện")).toBeVisible();
    const stops = within(screen.getByRole("list", { name: "Các điểm dừng" })).getAllByRole("listitem");
    expect(stops).toHaveLength(5);
    expect(stops[3]).toHaveTextContent("18:50Giao Minh PhátCái Răng, trước 19:30");
    expect(screen.getByRole("link", { name: /Gọi chị Lan/ })).toHaveAttribute("href", "tel:0900000001");
  });

  it("nhận chuyến thì ghi giờ bấm và đổi sang nút đi đến điểm 1", async () => {
    const source = createSource(createDriverTrip());
    await open(source);
    fireEvent.click(await screen.findByRole("button", { name: "Nhận chuyến" }));
    expect(await screen.findByRole("link", { name: /Đi đến điểm 1, còn 12 km/ })).toHaveAttribute("href", "/t/abc/stops/s-1");
    expect(source.send).toHaveBeenCalledWith("abc", { at: expect.any(String), type: "accept" });
    await waitFor(() => expect(localStorage.getItem("driver-trip:abc")).toBeNull());
  });

  it("mất sóng thì giữ giờ bấm, đóng mở lại trang vẫn còn, có mạng thì tự gửi", async () => {
    const source = createSource(createDriverTrip());
    source.send.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const first = await open(source);
    fireEvent.click(await screen.findByRole("button", { name: "Nhận chuyến" }));
    expect(await screen.findByText(/1 việc chưa tới văn phòng/)).toBeVisible();
    const kept = localStorage.getItem("driver-trip:abc");
    first.unmount();

    source.send.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await open(source);
    expect(await screen.findByRole("link", { name: /Đi đến điểm 1/ })).toBeVisible();
    expect(await screen.findByText(/1 việc chưa tới văn phòng/)).toBeVisible();
    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    await waitFor(() => expect(screen.queryByText(/1 việc chưa tới văn phòng/)).toBeNull());
    expect([source.send.mock.lastCall?.[1]]).toEqual(JSON.parse(kept ?? "[]"));
  });

  it("văn phòng từ chối thì báo lý do và chỉ gửi lại khi bấm", async () => {
    const source = createSource(createDriverTrip());
    source.send.mockRejectedValueOnce(Object.assign(new Error("Chuyến đã giao cho xe khác"), { statusCode: 409 }));
    await open(source);
    fireEvent.click(await screen.findByRole("button", { name: "Nhận chuyến" }));
    expect(await screen.findByText(/Chuyến đã giao cho xe khác/)).toBeVisible();
    await act(() => vi.advanceTimersByTimeAsync(20_000));
    expect(source.send).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Gửi lại" }));
    await waitFor(() => expect(source.send).toHaveBeenCalledTimes(2));
  });

  it("quá giờ nhận thì nhắc, điểm vừa đổi thì đánh dấu", async () => {
    vi.setSystemTime(new Date().setHours(13, 40, 0, 0));
    const trip = createDriverTrip();
    await open(createSource({ ...trip, stops: trip.stops.map((stop) => ({ ...stop, isChanged: stop.id === "s-4" })) }));
    expect(await screen.findByText(/Đã quá giờ nhận chuyến \(13:15\)/)).toBeVisible();
    expect(screen.getAllByText("Mới đổi")).toHaveLength(1);
  });

  it("chưa có giấy vận tải thì nút Mở bị khóa; xong hết điểm thì không còn nút đi tiếp", async () => {
    const trip = createDriverTrip("on-the-way");
    await open(createSource({ ...trip, stops: trip.stops.map((stop) => ({ ...stop, times: { departed: trip.startsAt } })), waybillUrl: null }));
    expect(await screen.findByText("Đã xong chuyến")).toBeVisible();
    expect(screen.getByText("Văn phòng chưa phát hành")).toBeVisible();
    expect(screen.queryByRole("link", { name: /điểm/ })).toBeNull();
  });
});

describe("điểm dừng", () => {
  const AT_STOP = "/t/abc/stops/s-4";

  it("bấm lần lượt từng bước, mỗi bước ghi một mốc giờ", async () => {
    standAt(9.985, 105.773);
    vi.setSystemTime(new Date().setHours(18, 46, 0, 0));
    const source = createSource(createDriverTrip("on-the-way"));
    await open(source, AT_STOP);
    expect(await screen.findByText("Điểm 4 trên 5, giao hàng")).toBeVisible();
    expect(screen.getByText("Sớm 40 phút")).toBeVisible();
    expect(screen.getByRole("link", { name: /Chỉ đường/ })).toHaveAttribute("href", expect.stringContaining("destination=9.985,105.773"));

    await press("Đã đến nơi");
    expect(await screen.findByText("Đã đến, 18:46")).toBeVisible();
    // Đến rồi thì không cần chỉ đường và lời dặn gọi trước nữa.
    expect(screen.queryByRole("link", { name: /Chỉ đường/ })).toBeNull();
    await press("Bắt đầu dỡ hàng");
    expect(await screen.findByText("Dỡ hàng, bắt đầu 18:46")).toBeVisible();
    await press("Đã dỡ đủ 5 kiện");
    expect(await screen.findByRole("button", { name: /Chụp biên bản giao hàng/ })).toBeVisible();
    await waitFor(() => expect(source.send).toHaveBeenCalledTimes(3));
    expect(source.send.mock.calls.map(([, action]) => action)).toMatchObject([
      { position: [105.773, 9.985], step: "arrived", stopId: "s-4" }, { step: "started" }, { step: "counted" },
    ]);
  });

  it("còn cách xa hơn 500 m thì hỏi lại trước khi ghi giờ đến", async () => {
    standAt(10.05, 105.8);
    const source = createSource(createDriverTrip("on-the-way"));
    await open(source, AT_STOP);
    await press("Đã đến nơi");
    await screen.findByRole("dialog", { name: "Bạn còn cách Kho Cái Răng 7,8 km" });
    expect(source.send).not.toHaveBeenCalled();
    await press("Vẫn ghi đã đến");
    expect(await screen.findByRole("button", { name: /Bắt đầu dỡ hàng/ })).toBeVisible();
  });

  it("điểm lấy hàng không cần biên bản, rời đi thì quay về chuyến", async () => {
    const trip = createDriverTrip("on-the-way");
    const at = trip.startsAt;
    const stops = trip.stops.map((stop) => (stop.id === "s-1" ? { ...stop, times: { arrived: at, counted: at, started: at } } : stop));
    await open(createSource({ ...trip, stops }), "/t/abc/stops/s-1");
    await press("Rời đi");
    expect(await screen.findByText("Chào anh An")).toBeVisible();
  });

  it("mở thẳng điểm chưa tới lượt thì quay về chuyến", async () => {
    await open(createSource(createDriverTrip("on-the-way")), "/t/abc/stops/s-5");
    expect(await screen.findByText("Chào anh An")).toBeVisible();
  });
});
