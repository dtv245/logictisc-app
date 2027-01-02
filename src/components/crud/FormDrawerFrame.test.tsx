import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { FormDrawerFrame } from "@/components/crud/FormDrawerFrame";
import { drawerLocationState, readBackgroundLocation } from "@/utils/router/backgroundLocation";

const Harness = ({ onClose }: { onClose: () => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} type="button">Mở ngăn</button>
      {open ? (
        <FormDrawerFrame
          footer={<button onClick={() => { onClose(); setOpen(false); }} type="button">Lưu đơn</button>}
          onClose={() => { onClose(); setOpen(false); }}
          subtitle="Nháp lưu trên máy này"
          testId="sample-drawer"
          title="Tạo đơn hàng"
        >
          <input aria-label="Tên đơn" />
        </FormDrawerFrame>
      ) : null}
    </>
  );
};

describe("FormDrawerFrame", () => {
  it("mở ngăn 680px với tiêu đề, chân ngăn và trả tiêu điểm về nút đã mở khi đóng", () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    const opener = screen.getByRole("button", { name: "Mở ngăn" });
    opener.focus();
    fireEvent.click(opener);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Tạo đơn hàng")).toBeInTheDocument();
    expect(screen.getByText("Nháp lưu trên máy này")).toBeInTheDocument();
    expect(screen.getByTestId("sample-drawer")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Lưu đơn" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(opener).toHaveFocus();
  });
});

describe("backgroundLocation", () => {
  it("giữ nguyên trang nền ban đầu khi chuyển giữa nhiều ngăn liên tiếp", () => {
    const listLoc = { hash: "", key: "k1", pathname: "/loads", search: "?page=2", state: null };
    const first = drawerLocationState(listLoc);
    expect(first.backgroundLocation).toBe(listLoc);

    const drawerLoc = { hash: "", key: "k2", pathname: "/loads/create", search: "", state: first };
    expect(readBackgroundLocation(drawerLoc)).toBe(listLoc);
    expect(drawerLocationState(drawerLoc).backgroundLocation).toBe(listLoc);

    // Sau F5: `history.state` mang `drawerSession` của lần tải cũ -> không mở ngăn nữa.
    const reloadedLoc = {
      hash: "",
      key: "k3",
      pathname: "/loads/create",
      search: "",
      state: { backgroundLocation: listLoc, drawerSession: "old-session" },
    };
    expect(readBackgroundLocation(reloadedLoc)).toBeUndefined();
  });
});
