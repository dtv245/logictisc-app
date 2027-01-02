/**
 * Bộ kiểm thử dùng chung cho chuẩn form C-01..C-16 (Mục 8: bài 2, 3, 4, 6).
 *
 * Truyền vào một `FormContractAdapter` mô tả cách mở/điền/gửi/hủy form, bộ kiểm thử tự sinh
 * 4 nhóm bài chuẩn:
 * - Bài 2: Bấm Lưu khi để trống -> hiện lỗi dưới ô, 0 yêu cầu gửi đi.
 * - Bài 3: Bấm đúp nút Lưu -> đúng 1 yêu cầu gửi đi; lỗi vẫn cho gửi lại.
 * - Bài 4: Nhấn Enter trong ô chữ / số / ngày -> không gửi form.
 * - Bài 6: Chưa nhập mà Hủy -> đóng ngay; đang nhập dở mà Hủy -> hỏi bằng modal AntD.
 */
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, type Mock } from "vitest";

export interface FormContractHandle {
  /** Bấm nút Lưu chính của form. */
  submit: () => unknown;
  /** Bấm nút Hủy / đóng của form (bài 6). */
  cancel?: () => unknown;
  /** Điền dữ liệu hợp lệ để form có thể gửi (bài 3, 4). */
  fillValid: () => unknown;
  /** Thay đổi ít nhất 1 ô để kích hoạt trạng thái dirty (bài 6; mặc định dùng `fillValid`). */
  makeDirty?: () => unknown;
  /** Các ô input (chữ, số, ngày) cần thử Enter không gửi (bài 4). */
  enterInputs: () => HTMLInputElement[];
  /** Biểu thức lỗi mong đợi khi bấm Lưu lúc để trống (bài 2). */
  emptyErrorPattern?: RegExp;
  /** Spy ghi nhận lời gọi API gửi form. */
  submitSpy: Mock;
  /** Xác nhận form đã đóng hoặc chuyển trang sau khi Hủy (bài 6). */
  expectClosed?: () => unknown;
  /** Lý do bỏ qua từng bài nếu không áp dụng cho form này. */
  skip?: Partial<Record<"empty" | "doubleSubmit" | "enterNoSubmit" | "discardConfirm", string>>;
}

export interface FormContractAdapter {
  name: string;
  render: () => Promise<FormContractHandle>;
}

const DISCARD_BODY = /Thay đổi bạn vừa nhập chưa được lưu/;

export const defineFormContractSuite = (adapter: FormContractAdapter) => {
  describe(`${adapter.name} — chuẩn form dùng chung (bài 2, 3, 4, 6)`, () => {
    it("bài 2: bấm Lưu khi để trống hiện lỗi dưới ô và không gửi yêu cầu", async () => {
      const handle = await adapter.render();
      if (handle.skip?.empty) return;

      await handle.submit();
      if (handle.emptyErrorPattern) {
        expect((await screen.findAllByText(handle.emptyErrorPattern)).length).toBeGreaterThan(0);
      } else {
        await waitFor(() => {
          expect(document.querySelectorAll(".ant-form-item-explain-error").length).toBeGreaterThan(0);
        });
      }
      expect(handle.submitSpy).not.toHaveBeenCalled();
    });

    it("bài 3: bấm đúp nút Lưu chỉ gửi đúng 1 yêu cầu và cho gửi lại sau lỗi", async () => {
      const handle = await adapter.render();
      if (handle.skip?.doubleSubmit) return;

      let rejectFirst: (reason?: unknown) => void = () => undefined;
      handle.submitSpy
        .mockImplementationOnce(
          () =>
            new Promise((_, reject) => {
              rejectFirst = reject;
            }),
        )
        .mockResolvedValueOnce({ data: { id: "retry-ok" } });

      await handle.fillValid();
      await handle.submit();
      await waitFor(() => expect(handle.submitSpy).toHaveBeenCalledTimes(1));

      await handle.submit();
      await new Promise((resolve) => setTimeout(resolve, 40));
      expect(handle.submitSpy).toHaveBeenCalledTimes(1);

      rejectFirst(new Error("temporary-500"));
      await new Promise((resolve) => setTimeout(resolve, 40));

      await handle.submit();
      await waitFor(() => expect(handle.submitSpy).toHaveBeenCalledTimes(2));
    });

    it("bài 4: nhấn Enter trong ô chữ, số hoặc ngày không gửi form", async () => {
      const handle = await adapter.render();
      if (handle.skip?.enterNoSubmit) return;

      await handle.fillValid();
      const inputs = handle.enterInputs();
      expect(inputs.length).toBeGreaterThan(0);

      for (const input of inputs) {
        const event = new KeyboardEvent("keydown", {
          bubbles: true,
          cancelable: true,
          key: "Enter",
        });
        input.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
      }
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(handle.submitSpy).not.toHaveBeenCalled();
    });

    it("bài 6: chưa nhập mà Hủy đóng ngay; đang nhập dở mà Hủy hỏi bằng modal AntD", async () => {
      const cleanHandle = await adapter.render();
      if (cleanHandle.skip?.discardConfirm || !cleanHandle.cancel || !cleanHandle.expectClosed) return;

      await cleanHandle.cancel();
      await waitFor(() => cleanHandle.expectClosed!());
      expect(screen.queryByText(DISCARD_BODY)).not.toBeInTheDocument();

      cleanup();

      const dirtyHandle = await adapter.render();
      await (dirtyHandle.makeDirty ? dirtyHandle.makeDirty() : dirtyHandle.fillValid());
      await dirtyHandle.cancel!();
      expect(await screen.findByText(DISCARD_BODY)).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Tiếp tục sửa" }));
      await waitFor(() => expect(screen.queryByText(DISCARD_BODY)).not.toBeInTheDocument());

      await dirtyHandle.cancel!();
      expect(await screen.findByText(DISCARD_BODY)).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Bỏ thay đổi" }));
      await waitFor(() => dirtyHandle.expectClosed!());
    });
  });
};
