import { fireEvent, render, screen } from "@testing-library/react";
import { App as AntdApp } from "antd";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { initializeAppI18n } from "@/locales";
import { LoginPage } from "@/pages/auth/LoginPage";

const login = vi.hoisted(() => ({ mutate: vi.fn() }));

vi.mock("@refinedev/core", () => ({ useLogin: () => ({ isLoading: false, mutate: login.mutate }) }));

const renderLogin = async (address: string) => {
  const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
  return render(
    <I18nextProvider i18n={i18n}>
      <AntdApp>
        <MemoryRouter initialEntries={[address]}>
          <LoginPage />
        </MemoryRouter>
      </AntdApp>
    </I18nextProvider>,
  );
};

describe("Màn đăng nhập", () => {
  beforeEach(() => login.mutate.mockReset());

  it("đăng nhập bằng Lark rồi trở về đúng trang đang mở dở", async () => {
    await renderLogin("/login?returnTo=%2Floads");
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập bằng Lark" }));
    expect(login.mutate).toHaveBeenCalledWith({ mode: "redirect", provider: "lark", returnTo: "/loads" });
  });

  it("đăng nhập bằng tài khoản công ty khi không dùng được Lark", async () => {
    await renderLogin("/login?returnTo=%2Floads");
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập bằng tài khoản công ty" }));
    expect(login.mutate).toHaveBeenCalledWith({ returnTo: "/loads" });
  });

  it("mở thẳng màn đăng nhập thì không gửi trang trở về", async () => {
    await renderLogin("/login");
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập bằng tài khoản công ty" }));
    expect(login.mutate).toHaveBeenCalledWith({});
    expect(screen.getByText("Chỉ nhân viên văn phòng có tài khoản. Tài xế không cần đăng nhập.")).toBeInTheDocument();
  });
});
