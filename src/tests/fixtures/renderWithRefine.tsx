/** Refine, i18n và Ant Design thật; chỉ data provider là giả. Dùng cho popup và màn CRUD. */
import { Refine, type BaseRecord, type DataProvider } from "@refinedev/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { App as AntdApp } from "antd";
import type { ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";

import { AntdLocaleProvider } from "@/components/layout/AntdLocaleProvider";
import { initializeAppI18n } from "@/locales";

const RESOURCES = [
  "customers", "drivers", "employees", "invoices", "loads", "payments", "roles", "terminals", "trips", "trucks",
].map((name) => ({ name }));

export interface RenderWithRefineOptions {
  /** `false` để backend từ chối quyền `create`. */
  canCreate?: boolean;
  /** Bản ghi backend trả về sau khi tạo; mặc định trả lại đúng dữ liệu đã gửi. */
  created?: BaseRecord;
  /** Bản ghi theo tên resource, dùng cho cả danh sách và chi tiết; không khai báo thì rỗng. */
  lists?: Record<string, BaseRecord[]>;
}

export async function renderWithRefine(node: ReactNode, { canCreate = true, created, lists = {} }: RenderWithRefineOptions = {}) {
  const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "vi" });
  const create = vi.fn(async ({ variables }: { resource: string; variables: Record<string, unknown> }) => ({
    data: created ?? { id: "created-id", ...variables },
  }));
  const update = vi.fn(async ({ id, variables }: { resource: string; id: string; variables: Record<string, unknown> }) => ({
    data: { id, ...variables },
  }));
  const dataProvider: DataProvider = {
    create: create as unknown as DataProvider["create"],
    deleteOne: vi.fn() as unknown as DataProvider["deleteOne"],
    getApiUrl: () => "http://localhost:8080",
    getList: vi.fn(async ({ resource }: { resource: string }) => {
      const data = lists[resource] ?? [];
      return { data, total: data.length };
    }) as unknown as DataProvider["getList"],
    getMany: vi.fn(async () => ({ data: [] })) as unknown as DataProvider["getMany"],
    getOne: vi.fn(async ({ resource, id }: { resource: string; id: string }) => ({
      data: lists[resource]?.find((record) => String(record.id) === String(id)) ?? { id: "1" },
    })) as unknown as DataProvider["getOne"],
    update: update as unknown as DataProvider["update"],
  };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });

  const result = render(
    <MemoryRouter>
      <I18nextProvider i18n={i18n}>
        <AntdLocaleProvider>
          <AntdApp>
            <QueryClientProvider client={client}>
              <Refine
                accessControlProvider={{ can: async ({ action }) => ({ can: action === "create" ? canCreate : true }) }}
                dataProvider={dataProvider}
                options={{ disableTelemetry: true }}
                resources={RESOURCES}
              >
                {node}
              </Refine>
            </QueryClientProvider>
          </AntdApp>
        </AntdLocaleProvider>
      </I18nextProvider>
    </MemoryRouter>,
  );
  return { ...result, create, update };
}

/** Nút mở popup, truyền vào prop `trigger` của các `*CreateModal`. */
export const openButton = (show: () => void) => (
  <button onClick={show} type="button">Mở popup</button>
);

export const openPopup = async (): Promise<HTMLElement> => {
  fireEvent.click(screen.getByRole("button", { name: "Mở popup" }));
  return screen.findByRole("dialog");
};

export const fillField = (label: RegExp, value: string): void => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};

export const submitPopup = (): void => {
  fireEvent.click(document.querySelector(".resource-form-modal__submit-btn") as HTMLElement);
};
