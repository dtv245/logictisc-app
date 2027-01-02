/** Ô gửi yêu cầu trên trang công khai: mở thư điền sẵn, thiếu điểm thì chưa gửi. */
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CustomerLandingPage } from "@/pages/customer/CustomerLandingPage";

describe("CustomerLandingPage", () => {
  afterEach(() => vi.restoreAllMocks());

  it("gửi yêu cầu thì mở thư có loại hàng, điểm lấy và điểm giao", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<CustomerLandingPage />);

    fireEvent.click(screen.getByRole("button", { name: "Container" }));
    expect(screen.getByRole("button", { name: "Container" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.change(screen.getByLabelText("Điểm lấy hàng"), { target: { value: "Cát Lái" } });
    fireEvent.change(screen.getByLabelText("Điểm giao hàng"), { target: { value: "Cần Thơ & Vĩnh Long" } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi yêu cầu" }));

    expect(open).toHaveBeenCalledTimes(1);
    const mail = new URL(String(open.mock.calls[0][0]));
    expect(mail.protocol + mail.pathname).toBe("mailto:hello@logisticsx.vn");
    expect(mail.searchParams.get("subject")).toBe("Yêu cầu tư vấn vận chuyển: Container");
    expect(mail.searchParams.get("body")).toBe("Loại: Container\nĐiểm lấy hàng: Cát Lái\nĐiểm giao hàng: Cần Thơ & Vĩnh Long");
  });

  it("chưa điền điểm lấy và điểm giao thì không mở thư", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<CustomerLandingPage />);
    fireEvent.click(screen.getByRole("button", { name: "Gửi yêu cầu" }));
    expect(open).not.toHaveBeenCalled();
  });
});
