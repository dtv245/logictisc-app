import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PageBarContext } from "@/components/ui/PageBarContext";
import { PageHeader } from "@/components/ui/PageHeader";

describe("PageHeader", () => {
  it("trang chi tiết có link trên đường dẫn, nút quay lại, nhãn và câu tóm tắt", () => {
    const onBack = vi.fn();
    render(
      <PageHeader
        breadcrumb={["Vận hành", <a href="/trips" key="trips">Chuyến xe</a>, "312"]}
        onBack={onBack}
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

  it("trang danh sách không có nút quay lại và dòng đường dẫn", () => {
    render(<PageHeader breadcrumb={["Đội xe", "Xe"]} title="Xe" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("nhãn giờ tải nói rõ đó là giờ app tải số liệu", async () => {
    render(<PageHeader title="Điều phối" updatedAt={new Date(2026, 11, 28, 9, 5).getTime()} />);
    fireEvent.mouseEnter(screen.getByRole("status"));
    expect(await screen.findByRole("tooltip")).toBeInTheDocument();
  });

  it("trong khung app: tên trang và nút nằm trên thanh, câu giải thích ở lại trong trang", () => {
    const [heading, actions] = [document.createElement("div"), document.createElement("div")];
    document.body.append(heading, actions);
    const setTitleId = vi.fn();
    const { unmount } = render(
      <PageBarContext.Provider value={{ actions, heading, narrow: false, setTitleId }}>
        <main>
          <PageHeader description="Giải thích" id="ten-trang" primary={<button type="button">Tạo đơn</button>} title="Đơn hàng" />
        </main>
      </PageBarContext.Provider>,
    );
    expect(within(heading).getByRole("heading", { name: "Đơn hàng" })).toHaveAttribute("id", "ten-trang");
    expect(within(actions).getByRole("button", { name: "Tạo đơn" })).toBeInTheDocument();
    expect(within(screen.getByRole("main")).getByText("Giải thích")).toBeInTheDocument();
    expect(setTitleId).toHaveBeenLastCalledWith("ten-trang");
    unmount();
    expect(setTitleId).toHaveBeenLastCalledWith(undefined);
    heading.remove();
    actions.remove();
  });
});
