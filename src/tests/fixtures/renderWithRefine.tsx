/** Refine, i18n và Ant Design thật; chỉ data provider là giả. Dùng cho popup và màn CRUD. */
import { Refine, type AuthProvider, type BaseRecord, type CustomParams, type DataProvider } from "@refinedev/core";
import routerProvider from "@refinedev/react-router-v6";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { App as AntdApp, ConfigProvider } from "antd";
import type { ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";

import { AntdLocaleProvider } from "@/components/layout/AntdLocaleProvider";
import { initializeAppI18n } from "@/locales";
import { appResources } from "@/resources/registry";

const RESOURCES = [
  "customers", "drivers", "employees", "invoices", "loads", "payments", "roles", "terminals", "trips", "trucks",
].map((name) => ({ name }));

export interface RenderWithRefineOptions {
  /** `false` để backend từ chối quyền `create`. */
  canCreate?: boolean;
  /** Địa chỉ đang mở và mẫu đường dẫn của màn, cho màn đọc `:id` hay `?view=`. */
  at?: { path: string; url: string };
  /** Bản ghi backend trả về sau khi tạo; mặc định trả lại đúng dữ liệu đã gửi. */
  created?: BaseRecord;
  /** Dữ liệu của `useCustom` và các lệnh riêng, theo địa chỉ. Là hàm thì nhận được nội dung đã gửi. */
  customs?: Record<string, unknown>;
  /** Người đang đăng nhập; bỏ trống là chưa đăng nhập. */
  identity?: Record<string, unknown>;
  /** Các quyền bị từ chối, dạng `"trips:list"`. */
  denied?: readonly string[];
  /** Lỗi khi đọc, theo `"trucks:list"` hoặc `"trucks:show"`. */
  failures?: Record<string, Error>;
  /** Bản ghi theo tên resource, dùng cho cả danh sách và chi tiết; không khai báo thì rỗng. */
  lists?: Record<string, BaseRecord[]>;
  /** Các `<Route>` khác, để kiểm tra màn chuyển đi đâu. */
  others?: ReactNode;
}

const authProviderOf = (identity: Record<string, unknown>): AuthProvider => ({
  check: async () => ({ authenticated: true }),
  getIdentity: async () => identity,
  login: async () => ({ success: true }),
  logout: async () => ({ success: true }),
  onError: async () => ({}),
});

export async function renderWithRefine(node: ReactNode, {
  at, canCreate = true, created, customs, denied = [], failures = {}, identity, lists = {}, others,
}: RenderWithRefineOptions = {}) {
  const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "vi" });
  const create = vi.fn(async ({ variables }: { resource: string; variables: Record<string, unknown> }) => ({
    data: created ?? { id: "created-id", ...variables },
  }));
  const update = vi.fn(async ({ id, variables }: { resource: string; id: string; variables: Record<string, unknown> }) => ({
    data: { id, ...variables },
  }));
  const read = <T,>(key: string, value: T): T => {
    if (failures[key]) throw failures[key];
    return value;
  };
  const getList = vi.fn(async ({ resource }: Parameters<DataProvider["getList"]>[0]) => {
    const data = read(`${resource}:list`, lists[resource] ?? []);
    return { data, total: data.length };
  });
  const dataProvider: DataProvider = {
    create: create as unknown as DataProvider["create"],
    ...(customs
      ? {
          custom: vi.fn(async (options: CustomParams) => {
            const answer = read(options.url, customs[options.url]);
            return { data: typeof answer === "function" ? await answer(options) : answer };
          }) as unknown as DataProvider["custom"],
        }
      : {}),
    deleteOne: vi.fn() as unknown as DataProvider["deleteOne"],
    getApiUrl: () => "http://localhost:8080",
    getList: getList as unknown as DataProvider["getList"],
    getMany: vi.fn(async () => ({ data: [] })) as unknown as DataProvider["getMany"],
    getOne: vi.fn(async ({ resource, id }: { resource: string; id: string }) => ({
      data: read(`${resource}:show`, lists[resource]?.find((record) => String(record.id) === String(id)) ?? { id: "1" }),
    })) as unknown as DataProvider["getOne"],
    update: update as unknown as DataProvider["update"],
  };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });

  const result = render(
    <MemoryRouter initialEntries={at ? [at.url] : undefined}>
      <I18nextProvider i18n={i18n}>
        <AntdLocaleProvider>
          <ConfigProvider theme={{ token: { motion: false } }}>
            <AntdApp>
              <QueryClientProvider client={client}>
                <Refine
                  authProvider={identity ? authProviderOf(identity) : undefined}
                  accessControlProvider={{
                    can: async ({ action, resource }) => ({
                      can: !denied.includes(`${resource}:${action}`) && (action !== "create" || canCreate),
                    }),
                  }}
                  dataProvider={dataProvider}
                  options={{ disableTelemetry: true }}
                  resources={at ? appResources : RESOURCES}
                  routerProvider={at ? routerProvider : undefined}
                >
                  {at ? <Routes><Route element={node} path={at.path} />{others}</Routes> : node}
                </Refine>
              </QueryClientProvider>
            </AntdApp>
          </ConfigProvider>
        </AntdLocaleProvider>
      </I18nextProvider>
    </MemoryRouter>,
  );
  return { ...result, create, getList, update };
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
