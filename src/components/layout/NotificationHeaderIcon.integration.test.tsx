/** Real Refine list queries prove permission/tenant gates and server-owned read state. */
import type { BaseRecord, DataProvider, GetListParams } from "@refinedev/core";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { NotificationHeaderIcon } from "@/components/layout/NotificationHeaderIcon";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";
import type { Notification } from "@/types/notifications/notifications.types";
import { ApiHttpError } from "@/lib/httpError";
vi.mock("@/hooks/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-finance" } }) }));
vi.mock("@/utils/notifications/notificationSound", () => ({ playNotificationSound: vi.fn() }));
const item: Notification = { id: "notice-101", title: "Recent shipment", message: "Arrival recorded", isRead: false, createdDate: "2026-10-05T08:00:00Z" };
function listProvider(read: () => Notification[], observe: (params: GetListParams) => void = () => undefined): DataProvider["getList"] {
  // Only this typed HTTP mock adapts the generic Refine result boundary.
  return async <TData extends BaseRecord>(params: GetListParams) => { observe(params); return { data: read() as unknown as TData[], total: 42 }; };
}
const Address = () => { const { pathname, search } = useLocation(); return <output data-testid="address">{pathname + search}</output>; };
describe("notification header integration", () => {
  it("fetches just recent widget data and does not fake read on navigation", async () => {
    const observe = vi.fn(); const request = vi.fn(async () => 2);
    await renderFinance(<NotificationHeaderIcon />, request, { role: "DRIVER", listRequest: listProvider(() => [item], observe) });
    fireEvent.click(await screen.findByRole("button", { name: "Notifications" })); expect(await screen.findByRole("button", { name: "Recent shipment (Unread)" })).toBeInTheDocument();
    expect(observe).toHaveBeenCalledWith(expect.objectContaining({ resource: "notifications", pagination: expect.objectContaining({ current: 1, pageSize: 20 }) }));
    expect(screen.queryByText("42")).not.toBeInTheDocument(); fireEvent.click(screen.getByRole("button", { name: "Recent shipment (Unread)" }));
    fireEvent.click(screen.getByRole("button", { name: "Notifications" })); expect(await screen.findByRole("button", { name: "Recent shipment (Unread)" })).toBeInTheDocument(); expect(request).not.toHaveBeenCalled();
  });
  it("refetches the header after persisted mark-read and retains the server result", async () => {
    let read = false; const request = vi.fn(async () => { read = true; return 1; }); const observe = vi.fn();
    await renderFinance(<NotificationHeaderIcon />, request, { role: "ADMIN", listRequest: listProvider(() => [{ ...item, isRead: read }], observe) });
    fireEvent.click(await screen.findByRole("button", { name: "Notifications" })); fireEvent.click(await screen.findByRole("button", { name: "Mark all as read" })); const modalTitle = await screen.findByText("Mark all as read", { selector: ".ant-modal-title" }); const dialog = modalTitle.closest(".ant-modal") as HTMLElement;
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirm" })); expect(await screen.findByRole("button", { name: "Recent shipment (Read)" })).toBeInTheDocument(); expect(request).toHaveBeenCalledTimes(1); expect(observe).toHaveBeenCalledTimes(2);
  });
  it("fails closed before list fetching when the authority is unknown", async () => {
    const observe = vi.fn(); const { client } = await renderFinance(<NotificationHeaderIcon />, async () => 0, { role: "UNKNOWN", listRequest: listProvider(() => [item], observe) });
    await waitFor(() => expect(client.getQueryCache().getAll().some((query) => query.state.status === "success")).toBe(true)); expect(screen.queryByRole("button", { name: "Notifications" })).not.toBeInTheDocument(); expect(observe).not.toHaveBeenCalled();
  });
  it("distinguishes loading, empty and failed widget requests", async () => {
    const pending: DataProvider["getList"] = () => new Promise(() => undefined);
    const loading = await renderFinance(<NotificationHeaderIcon />, async () => 0, { role: "ADMIN", listRequest: pending }); fireEvent.click(await screen.findByRole("button", { name: "Notifications" })); expect(document.querySelector(".ant-spin")).not.toBeNull(); expect(screen.queryByText("No notifications")).not.toBeInTheDocument(); loading.unmount();
    const empty = await renderFinance(<NotificationHeaderIcon />, async () => 0, { role: "ADMIN", listRequest: listProvider(() => []) }); fireEvent.click(await screen.findByRole("button", { name: "Notifications" })); expect(await screen.findByText("No notifications")).toBeInTheDocument(); empty.unmount();
    let fail = true; const list: DataProvider["getList"] = async <TData extends BaseRecord>() => { if (fail) throw new ApiHttpError({ statusCode: 500, code: "SERVER_ERROR", message: "Notice unavailable", requestId: "notice-request" }); return { data: [item] as unknown as TData[], total: 1 }; };
    await renderFinance(<NotificationHeaderIcon />, async () => 0, { role: "ADMIN", listRequest: list }); fireEvent.click(await screen.findByRole("button", { name: "Notifications" })); expect(await screen.findByText("Notice unavailable")).toBeInTheDocument(); fail = false; fireEvent.click(screen.getByRole("button", { name: "Try again" })); expect(await screen.findByRole("button", { name: "Recent shipment (Unread)" })).toBeInTheDocument();
  });

  it("does not render a forbidden notification response as an empty list", async () => {
    const forbidden: DataProvider["getList"] = async () => {
      throw new ApiHttpError({ statusCode: 403, code: "FORBIDDEN", message: "Notification access denied", requestId: "notification-forbidden" });
    };
    await renderFinance(<NotificationHeaderIcon />, async () => 0, { role: "ADMIN", listRequest: forbidden });
    fireEvent.click(await screen.findByRole("button", { name: "Notifications" }));

    expect(await screen.findByText("Notification access denied")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.queryByText("No notifications")).not.toBeInTheDocument();
  });

  it("moves focus into the popup on every opening and back to the button on Escape", async () => {
    await renderFinance(<NotificationHeaderIcon />, async () => 0, { role: "DRIVER", listRequest: listProvider(() => [item]) });
    const trigger = await screen.findByRole("button", { name: "Notifications" });

    for (let opening = 1; opening <= 2; opening += 1) {
      fireEvent.click(trigger);
      const popup = await screen.findByRole("dialog");
      await screen.findByRole("button", { name: "Recent shipment (Unread)" });
      await waitFor(() => expect(popup).toContainElement(document.activeElement as HTMLElement));
      fireEvent.keyDown(popup, { key: "Escape" });
      await waitFor(() => expect(trigger).toHaveFocus());
    }
  });

  it("shows the five newest in server order and links to the full page", async () => {
    const items = Array.from({ length: 20 }, (_, index): Notification => ({ ...item, id: `notice-${index}`, title: `Notice ${index}`, isRead: index > 6, severity: index === 4 ? "CRITICAL" : "INFO" }));
    await renderFinance(<><NotificationHeaderIcon /><Address /></>, async () => 0, { role: "ADMIN", listRequest: listProvider(() => items) });
    expect(await screen.findByTitle("7 unread")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));

    const popup = await screen.findByRole("dialog", { name: "Notifications" });
    expect(within(popup).getAllByRole("listitem").map((row) => within(row).getByRole("button").getAttribute("aria-label"))).toEqual(
      [0, 1, 2, 3, 4].map((index) => `Notice ${index} (Unread)`),
    );
    fireEvent.click(within(popup).getByRole("button", { name: "View all notifications" }));
    expect(screen.getByTestId("address")).toHaveTextContent("/notifications");
  });

  it("says there may be more when every loaded notification is unread", async () => {
    const items = Array.from({ length: 20 }, (_, index): Notification => ({ ...item, id: `notice-${index}` }));
    await renderFinance(<NotificationHeaderIcon />, async () => 0, { role: "ADMIN", listRequest: listProvider(() => items) });
    expect(await screen.findByText("20+")).toBeInTheDocument();
  });

  it("opens the screen that handles the notification, or the full page without permission", async () => {
    const overdue: Notification = { ...item, message: "Lô 1021 (Rice): late", eventType: "LOAD_OVERDUE", severity: "HIGH" };
    for (const [role, address] of [["DISPATCHER", "/tms/dispatch?filter=at-risk&q=1021"], ["DRIVER", "/notifications"]]) {
      const view = await renderFinance(<><NotificationHeaderIcon /><Address /></>, async () => 0, { role, listRequest: listProvider(() => [overdue]) });
      fireEvent.click(await screen.findByRole("button", { name: "Notifications" }));
      fireEvent.click(await screen.findByRole("button", { name: "Recent shipment (Unread)" }));
      expect(screen.getByTestId("address")).toHaveTextContent(address);
      view.unmount();
    }
  });
});
