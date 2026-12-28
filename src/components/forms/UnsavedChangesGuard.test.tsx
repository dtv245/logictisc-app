import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import { useSyncExternalStore } from "react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { UnsavedChangesGuard } from "@/components/forms/UnsavedChangesGuard";
import { allowUnsavedNavigation } from "@/utils/forms/unsavedGuardBypass";

const store = vi.hoisted(() => {
  let warnWhen = false;
  const listeners = new Set<() => void>();
  return {
    get: () => warnWhen,
    reset: (value: boolean) => {
      warnWhen = value;
      for (const listener of listeners) listener();
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
});

vi.mock("@refinedev/core", () => ({
  useWarnAboutChange: () => ({
    setWarnWhen: store.reset,
    warnWhen: useSyncExternalStore(store.subscribe, store.get, store.get),
  }),
}));

const renderGuard = () =>
  render(
    <ConfigProvider theme={{ token: { motion: false } }}>
      <App>
        <MemoryRouter initialEntries={["/customers/create"]}>
          <UnsavedChangesGuard />
          <Routes>
            <Route
              element={
                <div>
                  <h1>Form khách hàng</h1>
                  <Link to="/customers">Về danh sách</Link>
                </div>
              }
              path="/customers/create"
            />
            <Route element={<h1>Danh sách khách hàng</h1>} path="/customers" />
          </Routes>
        </MemoryRouter>
      </App>
    </ConfigProvider>,
  );

describe("UnsavedChangesGuard (L-11)", () => {
  beforeEach(() => {
    store.reset(false);
  });

  it("navigates immediately when form has no unsaved changes", async () => {
    renderGuard();
    fireEvent.click(screen.getByRole("link", { name: "Về danh sách" }));
    expect(await screen.findByText("Danh sách khách hàng")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("blocks in-app link navigation with AntD confirm modal when dirty and sets beforeunload", async () => {
    store.reset(true);
    renderGuard();

    const beforeUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(beforeUnload);
    expect(beforeUnload.defaultPrevented).toBe(true);

    fireEvent.click(screen.getByRole("link", { name: "Về danh sách" }));
    await screen.findByRole("dialog", { name: "Bỏ thay đổi?" });
    expect(screen.getByText("Form khách hàng")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục sửa" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByText("Form khách hàng")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "Về danh sách" }));
    await screen.findByRole("dialog", { name: "Bỏ thay đổi?" });
    fireEvent.click(screen.getByRole("button", { name: "Bỏ thay đổi" }));
    expect(await screen.findByText("Danh sách khách hàng")).toBeInTheDocument();
  });

  it("allows navigation immediately after save via allowUnsavedNavigation", async () => {
    store.reset(true);
    renderGuard();
    allowUnsavedNavigation();
    fireEvent.click(screen.getByRole("link", { name: "Về danh sách" }));
    expect(await screen.findByText("Danh sách khách hàng")).toBeInTheDocument();
  });
});
