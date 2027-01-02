/** Thông báo nổi chạy qua chuông thật và `notification` thật của antd; chỉ lớp HTTP là giả. */
import type { BaseRecord, DataProvider } from "@refinedev/core";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NotificationHeaderIcon } from "@/components/layout/NotificationHeaderIcon";
import { useNotificationFeed } from "@/components/layout/useNotificationFeed";
import { ApiHttpError } from "@/lib/httpError";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";
import type { Notification } from "@/types/notifications/notifications.types";
import { playNotificationSound } from "@/utils/notifications/notificationSound";

vi.mock("@/hooks/auth/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-finance" } }) }));
vi.mock("@/utils/notifications/notificationSound", () => ({ playNotificationSound: vi.fn() }));

const notice = (id: string, overrides: Partial<Notification>): Notification => ({
  id, title: `Notice ${id}`, message: `Message ${id}`, isRead: false, createdDate: "2026-12-25T08:00:00Z", ...overrides,
});
const critical = notice("critical", { severity: "CRITICAL", eventType: "LOAD_EXCEPTION", message: "Lô 1021 (Rice): tyre burst" });
const high = notice("high", { severity: "HIGH", eventType: "LOAD_OVERDUE" });
const medium = notice("medium", { severity: "MEDIUM", eventType: "INVOICE_DRAFT_PENDING" });
const info = notice("info", { severity: "INFO", eventType: "GENERAL" });

const Bell = () => <NotificationHeaderIcon feed={useNotificationFeed()} />;
const Shell = () => {
  const [signedIn, setSignedIn] = useState(true);
  const { pathname, search } = useLocation();
  return (
    <>
      {signedIn ? <Bell /> : null}
      <button onClick={() => setSignedIn(false)} type="button">Sign out</button>
      <output data-testid="address">{pathname + search}</output>
    </>
  );
};

/** Mở app với `initial`; `receive` là lần làm mới tiếp theo của chuông, `"down"` là máy chủ báo lỗi. */
const openApp = async (initial: Notification[], role = "ADMIN") => {
  let items: Notification[] | "down" = initial;
  const listRequest: DataProvider["getList"] = async <TData extends BaseRecord>() => {
    if (items === "down") throw new ApiHttpError({ statusCode: 503, code: "UNAVAILABLE", message: "Down", requestId: "r-1" });
    return { data: items as unknown as TData[], total: items.length };
  };
  const { client } = await renderFinance(<Shell />, async () => 0, { role, listRequest });
  await screen.findByRole("button", { name: "Notifications" });
  await waitFor(() => expect(client.isFetching()).toBe(0));
  return async (next: Notification[] | "down", { wait = false } = {}) => {
    items = next;
    if (!wait) await act(() => client.refetchQueries(["notification-header"]));
  };
};
const corner = () => [...document.querySelectorAll(".ant-notification-notice-message")].map((node) => node.textContent).sort();
/** antd vẽ thông báo ở nhịp sau, nên phải chờ. */
const expectCorner = (titles: string[]) => waitFor(() => expect(corner()).toEqual(titles));

describe("corner notifications", () => {
  beforeEach(() => vi.mocked(playNotificationSound).mockClear());
  afterEach(() => vi.useRealTimers());

  it("leaves notifications that were already there to the bell", async () => {
    const receive = await openApp([critical, high]);
    // Tin mới đến sau vẫn nổi lên một mình, không kéo theo tin cũ.
    await receive([medium, critical, high]);
    await expectCorner(["Notice medium"]);
    expect(playNotificationSound).not.toHaveBeenCalled();
  });

  it("shows a critical notice with sound and opens the screen that handles it", async () => {
    const receive = await openApp([high]);
    await receive([critical, high]);

    expect(await screen.findByRole("alert")).toHaveTextContent("Lô 1021 (Rice): tyre burst");
    expect(playNotificationSound).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "View load" }));
    expect(screen.getByTestId("address")).toHaveTextContent("/tms/dispatch?q=1021");
    await expectCorner([]);

    // Lần làm mới sau không bật lại tin vừa đóng.
    await receive([medium, critical, high]);
    await expectCorner(["Notice medium"]);
  });

  it("keeps critical until closed, urgent for 10 seconds, attention for 6, and never shows info", async () => {
    const receive = await openApp([]);
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await receive([critical, high, medium, info]);
    await expectCorner(["Notice critical", "Notice high", "Notice medium"]);

    await act(() => vi.advanceTimersByTimeAsync(5_000));
    expect(corner()).toHaveLength(3);
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    expect(corner()).toEqual(["Notice critical", "Notice high"]);
    await act(() => vi.advanceTimersByTimeAsync(4_000));
    expect(corner()).toEqual(["Notice critical"]);
    await act(() => vi.advanceTimersByTimeAsync(120_000));
    expect(corner()).toEqual(["Notice critical"]);
  });

  it("stays silent for anything below critical", async () => {
    const receive = await openApp([]);
    await receive([high, medium, info]);
    await expectCorner(["Notice high", "Notice medium"]);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(playNotificationSound).not.toHaveBeenCalled();
  });

  it("merges the same type into one line with a count, at the most urgent level", async () => {
    const receive = await openApp([]);
    const delay = notice("delay", { severity: "HIGH", eventType: "LOAD_EXCEPTION" });
    await receive([critical]);
    await receive([delay, critical]);

    await expectCorner(["2 notices: Incident on the road"]);
    expect(screen.getByRole("alert")).toHaveTextContent("Message delay");
    fireEvent.click(screen.getByRole("button", { name: "View all notifications" }));
    expect(screen.getByTestId("address")).toHaveTextContent("/notifications");
  });

  it("opens the notifications page when the user may not see the target screen", async () => {
    const receive = await openApp([], "DRIVER");
    await receive([critical]);
    await expectCorner(["Notice critical"]);
    expect(screen.queryByRole("button", { name: "View load" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View all notifications" }));
    expect(screen.getByTestId("address")).toHaveTextContent("/notifications");
  });

  it("keeps checking after a failed refresh, so a critical notice still arrives", async () => {
    const receive = await openApp([]);
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await receive("down");
    await receive([critical], { wait: true });
    await act(() => vi.advanceTimersByTimeAsync(61_000));
    await expectCorner(["Notice critical"]);
  });

  it("closes a notice once it has been read elsewhere", async () => {
    const receive = await openApp([]);
    await receive([critical, medium]);
    await expectCorner(["Notice critical", "Notice medium"]);
    await receive([{ ...critical, isRead: true }, { ...medium, isRead: true }]);
    await expectCorner([]);
  });

  it("removes open notices when the user signs out", async () => {
    const receive = await openApp([]);
    await receive([critical]);
    await expectCorner(["Notice critical"]);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await expectCorner([]);
  });
});
