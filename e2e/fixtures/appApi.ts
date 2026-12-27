/**
 * Mở cả app (`app-fixture.html`) với backend giả. Mỗi màn khai báo các đường dẫn nó cần:
 * `{ "GET /api/trips/:id": (request) => ... }`; đường dẫn không khai báo trả về trang rỗng.
 */
import type { Page } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HTML = path.join(path.dirname(fileURLToPath(import.meta.url)), "app-fixture.html");
const HOUR = 3_600_000;

/** "Bây giờ" của mọi bài kiểm thử: 10 giờ sáng hôm nay, để chạy lúc khuya dữ liệu mẫu không rơi sang ngày khác. */
const NOW = new Date().setHours(10, 0, 0, 0);
/** Thời điểm cách "bây giờ" `hours` giờ, để dữ liệu mẫu không bao giờ cũ. */
export const at = (hours: number) => new Date(NOW + hours * HOUR).toISOString();
export const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const paged = (items: unknown[]) => ({
  items, totalItems: items.length, totalPages: 1, currentPage: 1, pageSize: 20, hasNext: false,
});

/** Trang kiểu mới của backend: `data` là mảng, số trang nằm ở `meta.pagination`. */
export const listPage = (items: unknown[]) => ({ __page: items });

/** Phần lương trả thẳng dữ liệu, không bọc trong `data`. */
export const raw = (body: unknown) => ({ __raw: body });

/** Trả lỗi như backend thật: mã HTTP, mã lỗi và câu báo. */
export const failure = (status: number, code = "INTERNAL_ERROR", message = "") => ({ __failure: { status, code, message } });

export interface AppRequest {
  body: Record<string, unknown>;
  params: Record<string, string>;
  query: Record<string, string>;
}
type Handler = (request: AppRequest) => unknown;
export type AppApi = Record<string, Handler | object | null>;

export interface AppFixture {
  api?: AppApi;
  dark?: boolean;
  /** Các cờ `featureFlags` đang bật. */
  flags?: string[];
  locale?: string;
  roles?: string[];
  /** Nối dữ liệu mẫu cho các màn chưa có API; bỏ trống là "chưa kết nối" như app thật. */
  samples?: boolean;
  /** Mở app khi chưa đăng nhập. */
  signedOut?: boolean;
}

const matchPath = (pattern: string, pathname: string): Record<string, string> | null => {
  const expected = pattern.split("/");
  const actual = pathname.split("/");
  if (expected.length !== actual.length) return null;
  const params: Record<string, string> = {};
  const matches = expected.every((part, index) => {
    if (!part.startsWith(":")) return part === actual[index];
    params[part.slice(1)] = decodeURIComponent(actual[index]);
    return true;
  });
  return matches ? params : null;
};

/** Trả về danh sách lượt gọi API dạng `GET /api/trips?page=1`, dài ra theo thời gian. */
export const openApp = async (page: Page, address: string, { api = {}, dark, ...fixture }: AppFixture = {}) => {
  const calls: string[] = [];
  const handlers = Object.entries(api).map(([key, handler]) => {
    const [method, pattern] = key.split(" ");
    return { handler, method, pattern };
  });
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(
    ({ dark: isDark, ...appFixture }) => {
      Object.assign(window, { appFixture });
      if (isDark) localStorage.setItem("logistics_theme", "dark");
    },
    { dark, ...fixture },
  );
  await page.route((url) => !url.pathname.startsWith("/e2e/"), async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.resourceType() === "document") return route.fulfill({ path: HTML, contentType: "text/html" });
    if (!url.pathname.startsWith("/api/")) return route.fallback();

    calls.push(`${request.method()} ${url.pathname}${url.search}`);
    let data: unknown = paged([]);
    for (const { handler, method, pattern } of handlers) {
      const params = method === request.method() ? matchPath(pattern, url.pathname) : null;
      if (!params) continue;
      data = typeof handler === "function"
        ? (handler as Handler)({ body: (request.postDataJSON() ?? {}) as Record<string, unknown>, params, query: Object.fromEntries(url.searchParams) })
        : handler;
      break;
    }
    const problem = (data as { __failure?: { code: string; message: string; status: number } } | null)?.__failure;
    const bare = data as { __raw?: unknown } | null;
    if (bare && "__raw" in bare) return route.fulfill({ body: JSON.stringify(bare.__raw), contentType: "application/json", status: 200 });
    const items = (data as { __page?: unknown[] } | null)?.__page;
    return route.fulfill({
      status: problem?.status ?? 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: !problem, code: problem?.code ?? "OK", message: problem?.message ?? "", data: problem ? null : (items ?? data), errors: [],
        meta: {
          timestamp: new Date().toISOString(), path: url.pathname, requestId: "e2e",
          ...(items
            ? { pagination: { hasNext: false, hasPrevious: false, page: 1, size: Math.max(items.length, 20), total: items.length, totalPages: 1 } }
            : {}),
        },
      }),
    });
  });
  await page.goto(address);
  return calls;
};
