import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PageHeader } from "@/components/ui/PageHeader";

describe("PageHeader", () => {
  it("trang chi tiết có link trên đường dẫn, nút quay lại, nhãn và câu tóm tắt", () => {
    const onBack = vi.fn();
    render(
      <PageHeader
        breadcrumb={["Vận hành", <a href="/trips" key="trips">Chuyến xe</a>, "312"]}
        onBack={onBack}
        showTitle
        summary="Dĩ An đến Cần Thơ"
        tag={<span>Đang chạy</span>}
        title="312"
      />,
    );

    expect(screen.getByRole("link", { name: "Chuyến xe" })).toHaveAttribute("href", "/trips");
    expect(screen.getByRole("heading", { name: "312" })).toBeInTheDocument();
    expect(screen.getByText("Đang chạy")).toBeInTheDocument();
    expect(screen.getByText("Dĩ An đến Cần Thơ")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button"));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("trang danh sách không có nút quay lại", () => {
    render(<PageHeader breadcrumb={["Vận hành", "Chuyến xe"]} showTitle title="Chuyến xe" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
