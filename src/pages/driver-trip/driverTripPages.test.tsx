import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DriverTripSourceContext, type DriverTripSource } from "@/hooks/driver-trip/driverTripSource";
import { DriverIncidentPage } from "@/pages/driver-trip/DriverIncidentPage";
import { DriverProofPage } from "@/pages/driver-trip/DriverProofPage";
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
          <Route element={<DriverIncidentPage />} path="incident" />
          <Route element={<DriverStopPage />} path="stops/:stopId" />
          <Route element={<DriverProofPage />} path="stops/:stopId/proof" />
        </Route>
      </Routes>
    </DriverTripSourceContext.Provider>,
    { at: { path: "/t/:token/*", url } },
  );

/** Điện thoại đang đứng ở đây. */
const standAt = (latitude: number, longitude: number) =>
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition: (done: PositionCallback) => done({ coords: { latitude, longitude } } as GeolocationPosition) },
  });
const takePhoto = (index = 0) => {
  const photo = new File(["ảnh"], `anh-${index}.jpg`, { type: "image/jpeg" });
  fireEvent.change(document.querySelectorAll('input[type="file"]')[index], { target: { files: [photo] } });
  return photo;
};
/** Tên so theo phần chữ, vì nút vừa hết xoay còn giữ biểu tượng chờ trong jsdom. */
const press = async (name: string) => fireEvent.click(await screen.findByRole("button", { name: new RegExp(name) }));

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["Date", "setTimeout", "clearTimeout"] });
  vi.setSystemTime(new Date().setHours(13, 0, 0, 0));
  URL.createObjectURL = vi.fn(() => "blob:anh");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, "geolocation");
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

  it("bỏ việc bị từ chối thì màn trở về đúng với dữ liệu của văn phòng", async () => {
    const source = createSource(createDriverTrip());
    source.send.mockRejectedValueOnce(Object.assign(new Error("Chuyến đã giao cho xe khác"), { statusCode: 409 }));
    await open(source);
    await press("Nhận chuyến");
    await press("Bỏ việc này");
    expect(await screen.findByRole("button", { name: "Nhận chuyến" })).toBeVisible();
    expect(localStorage.getItem("driver-trip:abc")).toBeNull();
    expect(source.send).toHaveBeenCalledTimes(1);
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

describe("chụp biên bản", () => {
  const PROOF = "/t/abc/stops/s-4/proof";
  /** Đã dỡ đủ hàng ở Kho Cái Răng, chỉ còn chụp biên bản. */
  const unloaded = () => {
    const trip = createDriverTrip("on-the-way");
    const at = trip.startsAt;
    return { ...trip, stops: trip.stops.map((stop) => (stop.id === "s-4" ? { ...stop, times: { arrived: at, counted: at, started: at } } : stop)) };
  };
  const openWithPhoto = async (source = createSource(unloaded())) => {
    await open(source, PROOF);
    await screen.findByRole("button", { name: /Mở camera/ });
    const photo = takePhoto();
    await screen.findByText("Ảnh rõ, đọc được số đơn");
    return { photo, source };
  };

  it("có ảnh và đủ thông tin thì gửi, ghi giờ rời điểm và quay về chuyến", async () => {
    standAt(9.985, 105.773);
    const { photo, source } = await openWithPhoto();
    expect(await screen.findByText(/Chụp tại Kho Cái Răng, 13:00/)).toBeVisible();
    fireEvent.change(screen.getByLabelText("Người ký nhận"), { target: { value: " Nguyễn Đăng Khoa " } });
    await press("Gửi và đi điểm tiếp theo");
    expect(await screen.findByRole("link", { name: /Đi đến điểm 5/ })).toBeVisible();
    expect(source.send).toHaveBeenCalledWith("abc", expect.objectContaining({
      damaged: 0, photos: [photo], received: 5, refusalReason: null, signerName: "Nguyễn Đăng Khoa", stopId: "s-4", type: "proof",
    }));
  });

  it("thiếu người ký, hoặc nhận cộng hỏng không bằng số kiện giao thì chưa gửi", async () => {
    const { source } = await openWithPhoto();
    fireEvent.change(screen.getByLabelText("Kiện hỏng"), { target: { value: "2" } });
    await press("Gửi và đi điểm tiếp theo");
    expect(await screen.findByText("Nhập tên người ký nhận")).toBeInTheDocument();
    expect(screen.getByText("Nhận cộng hỏng phải bằng 5 kiện")).toBeInTheDocument();
    expect(screen.getByText("Chụp ít nhất một ảnh kiện hỏng")).toBeInTheDocument();
    expect(source.send).not.toHaveBeenCalled();
  });

  it("ảnh chưa gửi xong thì trình duyệt hỏi lại trước khi đóng trang", async () => {
    const source = createSource(unloaded());
    source.send.mockRejectedValue(new TypeError("Failed to fetch"));
    await openWithPhoto(source);
    const leave = () => window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
    expect(leave()).toBe(true);
    fireEvent.change(screen.getByLabelText("Người ký nhận"), { target: { value: "Khoa" } });
    await press("Gửi và đi điểm tiếp theo");
    expect(await screen.findByText("Giữ trang này mở tới khi gửi xong ảnh.")).toBeVisible();
    expect(leave()).toBe(false);
  });

  it("có kiện hỏng thì gửi kèm ảnh kiện hỏng", async () => {
    const { photo, source } = await openWithPhoto();
    fireEvent.change(screen.getByLabelText("Người ký nhận"), { target: { value: "Khoa" } });
    fireEvent.change(screen.getByLabelText("Số kiện nhận"), { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText("Kiện hỏng"), { target: { value: "1" } });
    await screen.findByRole("button", { name: "Chụp ảnh" });
    const broken = takePhoto(0);
    await screen.findByRole("button", { name: "Bỏ ảnh 1" });
    await press("Gửi và đi điểm tiếp theo");
    await waitFor(() => expect(source.send).toHaveBeenCalledWith("abc", expect.objectContaining({ damaged: 1, photos: [photo, broken], received: 4 })));
  });

  it("người nhận không ký thì phải ghi lý do và gọi văn phòng trước khi rời đi", async () => {
    const { source } = await openWithPhoto();
    fireEvent.click(screen.getByRole("checkbox", { name: "Người nhận không ký" }));
    expect(await screen.findByRole("link", { name: /Gọi chị Lan/ })).toBeInTheDocument();
    // Không ký thì không đòi chữ ký trong ảnh.
    expect(screen.queryByText("Có chữ ký người nhận")).toBeNull();
    fireEvent.change(await screen.findByLabelText("Lý do không ký"), { target: { value: "Đòi hóa đơn trước" } });
    await press("Gửi biên bản");
    expect(await screen.findByRole("button", { name: /Rời đi/ })).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent("Đòi hóa đơn trước");
    expect(source.send).toHaveBeenCalledWith("abc", expect.objectContaining({ refusalReason: "Đòi hóa đơn trước", signerName: null }));
  });

  it("ảnh mờ thì nhắc chụp lại; không kiểm tra được thì vẫn gửi được", async () => {
    const source = createSource(unloaded());
    source.checkProof.mockResolvedValueOnce({ hasSignature: false, isReadable: false }).mockRejectedValueOnce(new Error("offline"));
    await open(source, PROOF);
    await screen.findByRole("button", { name: /Mở camera/ });
    takePhoto();
    expect(await screen.findByText(/Ảnh mờ, chưa đọc được số đơn/)).toBeVisible();
    expect(screen.getByText("Chưa thấy chữ ký người nhận")).toBeVisible();
    vi.setSystemTime(new Date().setHours(13, 2, 0, 0));
    takePhoto();
    expect(await screen.findByText(/Chưa kiểm tra được ảnh/)).toBeVisible();
    expect(screen.getByRole("button", { name: /Gửi và đi điểm tiếp theo/ })).toBeEnabled();
  });
});

describe("báo sự cố", () => {
  const INCIDENT = "/t/abc/incident";
  const answer = (question: string, choice: "Có" | "Không") =>
    fireEvent.click(within(screen.getByLabelText(question)).getByRole("radio", { name: choice }));

  it("chưa chọn loại và chưa trả lời hai câu thì chưa gửi; tai nạn thì bắt buộc có ảnh", async () => {
    const source = createSource(createDriverTrip("on-the-way"));
    await open(source, INCIDENT);
    await press("Gửi cho điều phối viên");
    expect(await screen.findByText("Chọn loại sự cố")).toBeInTheDocument();
    expect(screen.getAllByText("Chọn Có hoặc Không")).toHaveLength(2);
    fireEvent.click(screen.getByRole("radio", { name: "Tai nạn" }));
    await press("Gửi cho điều phối viên");
    expect(await screen.findByText("Tai nạn hoặc hàng hỏng thì phải có ảnh")).toBeInTheDocument();
    expect(source.send).not.toHaveBeenCalled();
  });

  it("có người bị thương thì nút gọi 115 đứng đầu", async () => {
    await open(createSource(createDriverTrip("on-the-way")), INCIDENT);
    await screen.findByText("Có ai bị thương?");
    expect(screen.queryByRole("link", { name: /115/ })).toBeNull();
    answer("Có ai bị thương?", "Có");
    const call = await screen.findByRole("link", { name: /Gọi cấp cứu 115/ });
    expect(call).toHaveAttribute("href", "tel:115");
    expect(call.compareDocumentPosition(screen.getByRole("button", { name: "Gửi cho điều phối viên" }))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("gửi kèm giờ và vị trí, chờ văn phòng nhận rồi chạy tiếp", async () => {
    standAt(10.34, 106.03);
    const trip = createDriverTrip("on-the-way");
    const source = createSource(trip);
    await open(source, INCIDENT);
    fireEvent.click(await screen.findByRole("radio", { name: "Xe hỏng" }));
    answer("Xe còn chạy được?", "Không");
    answer("Có ai bị thương?", "Không");
    fireEvent.change(screen.getByLabelText("Mô tả"), { target: { value: "Nổ lốp sau bên trái" } });
    await screen.findByText("Lúc 13:00");
    await press("Gửi cho điều phối viên");
    // Máy chủ mẫu chưa ghi tiến độ nào: coi như văn phòng chưa xác nhận đã nhận.
    expect(await screen.findByText("Đang gửi cho văn phòng")).toBeVisible();
    expect(source.send).toHaveBeenCalledWith("abc", expect.objectContaining({
      canDrive: false, description: "Nổ lốp sau bên trái", hasInjury: false, incidentType: "BREAKDOWN", photos: [], position: [106.03, 10.34], type: "incident",
    }));
    await press("Sửa xong, chạy tiếp");
    expect(await screen.findByText("Điểm 4 trên 5, giao hàng")).toBeVisible();
  });

  it("văn phòng cập nhật thì thấy ai đang xử lý", async () => {
    const trip = createDriverTrip("on-the-way");
    const progress = [
      { at: trip.startsAt, detail: "Đang gọi cứu hộ", state: "done" as const, title: "chị Lan đã nhận" },
      { at: null, detail: null, state: "todo" as const, title: "Báo khách giờ giao mới" },
    ];
    await open(createSource({ ...trip, incident: { description: "Nổ lốp", progress, sentAt: trip.startsAt, type: "BREAKDOWN" } }), INCIDENT);
    expect(await screen.findByText("Văn phòng đã nhận")).toBeVisible();
    expect(screen.getByText("14:00 chị Lan đã nhận")).toBeVisible();
    expect(screen.getByText("Báo khách giờ giao mới")).toBeVisible();
    expect(screen.getByRole("link", { name: /Gọi chị Lan, điều phối viên/ })).toBeVisible();
  });
});
