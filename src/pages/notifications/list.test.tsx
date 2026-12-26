/** Trang Thông báo chạy trên truy vấn Refine và kiểm tra quyền thật; chỉ lớp HTTP là giả. */
import type { BaseRecord, DataProvider, GetListParams } from "@refinedev/core";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { enMessages } from "@/locales/en";
import { NotificationList } from "@/pages/notifications/list";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";
import type { Notification } from "@/types/notifications/notifications.types";

vi.mock("@/hooks/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-finance" } }) }));

const today = new Date().toISOString();
const notices: Notification[] = [
  { id: "n-1", title: "Breakdown reported", message: "Lô 1021 (Rice, khách Gia Hưng): tyre burst", isRead: false, createdDate: today, severity: "CRITICAL", eventType: "LOAD_EXCEPTION" },
  { id: "n-2", title: "Delivery is late", message: "Lô 1024 (Steel): not delivered", isRead: false, createdDate: today, severity: "HIGH", eventType: "LOAD_OVERDUE" },
  { id: "n-3", title: "Drafts are waiting", message: "One old draft", isRead: true, createdDate: today, severity: "MEDIUM", eventType: "INVOICE_DRAFT_PENDING" },
  { id: "n-4", title: "Licence expires soon", message: "19 days left", isRead: true, createdDate: "2026-01-05T08:00:00Z", severity: "MEDIUM", eventType: "DRIVER_DOCUMENT_EXPIRY" },
  { id: "n-5", title: "Office closed", message: "Holiday", isRead: true, createdDate: "2026-01-04T08:00:00Z", severity: "INFO", eventType: "GENERAL" },
];

const respond = (data: Notification[], total = data.length, observe: (params: GetListParams) => void = () => undefined): DataProvider["getList"] =>
  async <TData extends BaseRecord>(params: GetListParams) => {
    observe(params);
    return { data: data as unknown as TData[], total };
  };

const Address = () => {
  const { pathname, search } = useLocation();
  return <output data-testid="address">{pathname + search}</output>;
};
const renderPage = (listRequest: DataProvider["getList"], role = "ADMIN") =>
  renderFinance(<><NotificationList /><Address /></>, async () => 0, { role, listRequest });
const titles = () => screen.queryAllByRole("listitem").map((row) => row.querySelector("strong, .ant-typography")?.textContent);

describe("NotificationList (/notifications)", () => {
  it("shows the unread count, levels from the backend, and groups rows by day", async () => {
    const observe = vi.fn();
    await renderPage(respond(notices, 5, observe));

    expect(await screen.findByText("2 unread")).toBeInTheDocument();
    expect(observe).toHaveBeenCalledWith(expect.objectContaining({
      resource: "notifications",
      pagination: expect.objectContaining({ current: 1, pageSize: 100 }),
    }));
    const todayRows = within(screen.getByRole("region", { name: "Today" })).getAllByRole("listitem");
    expect(todayRows).toHaveLength(3);
    expect(within(todayRows[0]).getByRole("status", { name: "Critical" })).toBeInTheDocument();
    expect(within(todayRows[0]).getByText(/^Incident on the road, /)).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Earlier" })).getAllByRole("listitem")).toHaveLength(2);
  });

  it("filters by group, read state and level, and counts each group", async () => {
    await renderPage(respond(notices));
    await screen.findByText("Breakdown reported");

    const groups = within(screen.getByRole("menu", { name: "Filter by group" }));
    expect(groups.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "All 5", "Operations 2", "Documents 1", "Finance, payroll 1",
    ]);

    fireEvent.click(groups.getByRole("menuitem", { name: /Operations/ }));
    expect(titles()).toEqual(["Breakdown reported", "Delivery is late"]);

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Filter by level" }));
    fireEvent.click(await screen.findByText("Urgent", { selector: ".ant-select-item-option-content" }));
    expect(titles()).toEqual(["Delivery is late"]);

    fireEvent.click(groups.getByRole("menuitem", { name: /Finance/ }));
    fireEvent.click(await screen.findByRole("button", { name: /clear filters/i }));
    expect(titles()).toHaveLength(5);

    fireEvent.click(screen.getByRole("tab", { name: /Unread/ }));
    expect(titles()).toEqual(["Breakdown reported", "Delivery is late"]);
  });

  it("opens the screen that handles the notification", async () => {
    await renderPage(respond(notices));
    fireEvent.click(await screen.findByRole("button", { name: "View load: Delivery is late" }));
    expect(screen.getByTestId("address")).toHaveTextContent("/tms/dispatch?filter=at-risk&q=1024");
    expect(screen.queryByRole("button", { name: /Office closed/ })).not.toBeInTheDocument();
  });

  it("offers no button for a screen the user may not open", async () => {
    await renderPage(respond(notices), "ACCOUNTANT");
    expect(await screen.findByRole("button", { name: "Open invoices: Drafts are waiting" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Licence expires soon/ })).not.toBeInTheDocument();
  });

  it("explains the scope of the filters and pages through older notifications", async () => {
    const observe = vi.fn();
    await renderPage(respond(notices, 240, observe));
    expect(await screen.findByText("Filters and counts cover the 5 notifications on this page.")).toBeInTheDocument();
    fireEvent.click(document.querySelector(".ant-pagination-item-2")!);
    await waitFor(() => expect(observe).toHaveBeenCalledWith(expect.objectContaining({ pagination: expect.objectContaining({ current: 2 }) })));
  });

  it("tells an empty list from a failed request, and retries", async () => {
    const empty = await renderPage(respond([]));
    expect(await screen.findByText(enMessages.asyncState.emptyDescription)).toBeInTheDocument();
    empty.unmount();

    let fail = true;
    await renderPage(async <TData extends BaseRecord>() => {
      if (fail) throw new ApiHttpError({ statusCode: 500, code: "SERVER_ERROR", message: "Notice unavailable", requestId: "r-1" });
      return { data: notices as unknown as TData[], total: 5 };
    });
    expect(await screen.findByText("Notice unavailable")).toBeInTheDocument();
    // Tải lỗi thì không ghi số 0, kẻo hiểu nhầm là không có thông báo.
    expect(screen.queryByText("0 unread")).not.toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /All/ })).not.toHaveTextContent("0");
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: /try again|retry/i }));
    expect(await screen.findByText("Breakdown reported")).toBeInTheDocument();
  });
});
