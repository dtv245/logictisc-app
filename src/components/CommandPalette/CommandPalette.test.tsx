import { fireEvent, render, screen } from "@testing-library/react";
import type { i18n as I18nInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { CommandPalette } from "@/components/CommandPalette/CommandPalette";
import { initializeAppI18n } from "@/locales";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

let i18n: I18nInstance;

beforeAll(async () => {
  i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
});

const renderPalette = (
  props: Partial<Parameters<typeof CommandPalette>[0]> = {},
) => {
  return render(
    <MemoryRouter>
      <I18nextProvider i18n={i18n}>
        <CommandPalette open={true} onClose={vi.fn()} {...props} />
      </I18nextProvider>
    </MemoryRouter>,
  );
};

describe("CommandPalette", () => {
  it("render danh sách các màn hình chính khi mở", () => {
    renderPalette();

    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(screen.getByText("Tổng quan")).toBeInTheDocument();
    expect(screen.getByText("Điều phối")).toBeInTheDocument();
  });

  it("tìm kiếm tiếng Việt không dấu khớp chính xác", () => {
    renderPalette();

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "dieu phoi" } });

    expect(screen.getByText("Điều phối")).toBeInTheDocument();
    expect(screen.queryByText("Hóa đơn")).not.toBeInTheDocument();
  });

  it("tìm kiếm theo route URL", () => {
    renderPalette();

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "/tms/dispatch" } });

    expect(screen.getByText("Điều phối")).toBeInTheDocument();
    // Duyệt AI là tab của /tms/dispatch, không còn là màn riêng trong palette.
    expect(screen.queryByText("Duyệt AI")).not.toBeInTheDocument();
  });

  it("nhấn phím Enter để điều hướng đến màn hình đang chọn", () => {
    const onClose = vi.fn();
    renderPalette({ onClose });

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "Điều phối" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(mockNavigate).toHaveBeenCalledWith("/tms/dispatch");
    expect(onClose).toHaveBeenCalled();
  });

  it("hiển thị Live Badge khi mục có dữ liệu liveBadges", () => {
    renderPalette({
      liveBadges: {
        "app:tms-dispatch": { count: 8, status: "warning" },
      },
    });

    expect(screen.getByText("8")).toBeInTheDocument();
  });
});
