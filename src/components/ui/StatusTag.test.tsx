import { render, screen } from "@testing-library/react";
import { ConfigProvider, Tag } from "antd";
import { describe, expect, it } from "vitest";

import { StatusTag } from "@/components/ui/StatusTag";
import { createAppTheme } from "@/config/appTheme";

describe("StatusTag", () => {
  it("renders the default neutral tone as a status announcement", () => {
    render(<StatusTag label="Draft" />);
    expect(screen.getByRole("status", { name: "Draft" })).toHaveClass("status-tag--neutral");
  });

  it("renders an error semantic tone without becoming an interactive control", () => {
    render(<StatusTag label="Failed" tone="error" />);
    expect(screen.getByRole("status", { name: "Failed" })).toHaveClass("status-tag--error");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("đổi màu theo chế độ sáng và tối", () => {
    const tag = (dark: boolean) => (
      <ConfigProvider theme={createAppTheme({ dark })}>
        <StatusTag label="Sẵn sàng" tone="success" />
      </ConfigProvider>
    );
    const { rerender } = render(tag(false));
    const light = getComputedStyle(screen.getByRole("status")).backgroundColor;
    expect(light).toBe("rgba(16, 185, 129, 0.1)");

    rerender(tag(true));
    expect(getComputedStyle(screen.getByRole("status")).backgroundColor).not.toBe(light);
  });

  it("có chấm màu của tông đứng trước chữ, có biểu tượng thì không vẽ chấm", () => {
    render(
      <ConfigProvider theme={createAppTheme({ dark: false })}>
        <StatusTag label="Trễ" tone="error" />
        <StatusTag label="Cấm chạy" statusKey="stop" statusMap={{ stop: { icon: <i data-testid="stop" />, tone: "error" } }} />
      </ConfigProvider>,
    );
    const dotOf = (name: string) => screen.getByRole("status", { name }).querySelector(".status-tag__dot");
    expect(dotOf("Trễ")).toHaveStyle({ backgroundColor: "#f43f5e" });
    expect(dotOf("Cấm chạy")).toBeNull();
  });

  it("bảng riêng thắng tông truyền vào, không phân biệt hoa thường, kèm được biểu tượng", () => {
    const statusMap = {
      driving: "processing",
      out_of_service: { tone: "error", icon: <i data-testid="stop" /> },
    } as const;
    render(
      <>
        <StatusTag label="Đang lái" statusKey="DRIVING" statusMap={statusMap} />
        <StatusTag label="Không đạt" statusKey="out_of_service" statusMap={statusMap} />
        <StatusTag label="Lạ" tone="warning" statusKey="unknown" statusMap={statusMap} />
      </>,
    );
    expect(screen.getByRole("status", { name: "Đang lái" })).toHaveClass("status-tag--processing");
    expect(screen.getByRole("status", { name: "Không đạt" })).toHaveClass("status-tag--error");
    expect(screen.getByTestId("stop")).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Lạ" })).toHaveClass("status-tag--warning");
  });
});

it("thẻ màu thường của antd cũng dùng chữ đọc được", () => {
  render(
    <ConfigProvider theme={createAppTheme({ dark: false })}>
      <Tag color="warning">Cảnh báo</Tag>
      <Tag color="orange">Cam</Tag>
    </ConfigProvider>,
  );
  // jsdom không xếp đúng độ ưu tiên của hai lớp CSS, nên đọc luật mà antd sinh ra.
  const css = [...document.querySelectorAll("style")].map((style) => style.textContent).join("");
  expect(css).toContain(".ant-tag.ant-tag-warning{color:#92400e");
  expect(css).toContain(".ant-tag.ant-tag-orange{color:#92400e");
});
