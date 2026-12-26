/**
 * Unit & Integration Tests cho nâng cấp Table Components:
 * - ActionButtons: vùng chạm >= 32px, Tooltip/aria-label, hover danger, pessimistic loading, menu overflow > 3 actions.
 */

import { describe, it, expect, beforeAll, vi } from "vitest";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Refine, type BaseRecord, type DataProvider } from "@refinedev/core";
import { App as AntdApp } from "antd";
import { I18nextProvider } from "react-i18next";
import type { i18n as I18nInstance } from "i18next";

import { initializeAppI18n } from "@/locales";
import { ActionButtons } from "@/components/crud/ActionButtons";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

let i18nInstance: I18nInstance;

const mockDataProvider: DataProvider = {
  create: vi.fn(async () => ({ data: { id: "1" } })) as unknown as DataProvider["create"],
  deleteOne: vi.fn(async () => ({ data: { id: "1" } })) as unknown as DataProvider["deleteOne"],
  getApiUrl: () => "http://localhost:8080",
  getList: vi.fn(async () => ({ data: [], total: 0 })) as unknown as DataProvider["getList"],
  getMany: vi.fn(async () => ({ data: [] })) as unknown as DataProvider["getMany"],
  getOne: vi.fn(async () => ({ data: { id: "1" } })) as unknown as DataProvider["getOne"],
  update: vi.fn(async () => ({ data: { id: "1" } })) as unknown as DataProvider["update"],
};

beforeAll(async () => {
  i18nInstance = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
});

const renderWithProviders = (node: ReactNode) => {
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <Refine
          dataProvider={mockDataProvider}
          resources={[
            {
              name: "trucks",
              list: "/trucks",
              show: "/trucks/show/:id",
              edit: "/trucks/edit/:id",
            },
          ]}
        >
          <I18nextProvider i18n={i18nInstance}>
            <AntdApp>{node}</AntdApp>
          </I18nextProvider>
        </Refine>
      </QueryClientProvider>
    </MemoryRouter>,
  );
};

describe("ActionButtons — a11y, vùng chạm >= 32px, Tooltip, aria-label và overflow menu", () => {
  it("các nút hành động có kích thước tối thiểu >= 32px và đầy đủ aria-label", () => {
    const record: BaseRecord = { id: "cust-1", name: "Công ty ABC" };
    const { container } = renderWithProviders(
      <ActionButtons record={record} resource="customers" />,
    );

    const showBtn = container.querySelector(".refine-show-button");
    const editBtn = container.querySelector(".refine-edit-button");
    const deleteBtn = container.querySelector(".refine-delete-button");

    expect(showBtn).toBeInTheDocument();
    expect(editBtn).toBeInTheDocument();
    expect(deleteBtn).toBeInTheDocument();

    expect(showBtn).toHaveAttribute("aria-label", "Xem Công ty ABC");
    expect(editBtn).toHaveAttribute("aria-label", "Sửa Công ty ABC");
    expect(deleteBtn).toHaveAttribute("aria-label", "Xóa Công ty ABC");

    expect(showBtn).toHaveStyle({ minWidth: "32px", minHeight: "32px" });
    expect(deleteBtn).toHaveStyle({ minWidth: "32px", minHeight: "32px" });
  });

  it("nút Xóa có class table-action-btn--delete để chuyển màu danger khi hover", () => {
    const record: BaseRecord = { id: "cust-1", name: "Công ty ABC" };
    const { container } = renderWithProviders(
      <ActionButtons record={record} resource="customers" />,
    );

    const deleteBtn = container.querySelector(".table-action-btn--delete");
    expect(deleteBtn).toBeInTheDocument();
  });

  it("khi có > 3 hành động, gom các hành động vượt quá vào menu '...'", () => {
    const record: BaseRecord = { id: "cust-1", name: "Công ty ABC" };
    const extraActions = [
      { key: "clone", label: "Nhân bản", onClick: vi.fn() },
      { key: "print", label: "In phiếu", onClick: vi.fn() },
    ];

    const { container } = renderWithProviders(
      <ActionButtons
        record={record}
        resource="customers"
        extraActions={extraActions}
      />,
    );

    // Có Show và Edit ở ngoài, và 1 nút More "..."
    expect(container.querySelector(".refine-show-button")).toBeInTheDocument();
    expect(container.querySelector(".refine-edit-button")).toBeInTheDocument();

    // Nút ellipsis dropdown
    const moreBtn = container.querySelector(".ant-btn .anticon-ellipsis");
    expect(moreBtn).toBeInTheDocument();
  });
});
