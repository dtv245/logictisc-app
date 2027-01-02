import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App, ConfigProvider, Form, Input } from "antd";
import { describe, expect, it, vi } from "vitest";

import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";

const Harness = ({ onClose }: { onClose: () => void }) => {
  const [form] = Form.useForm();
  const { onCancel } = useFormDiscardConfirm(form, onClose);
  return (
    <Form form={form}>
      <Form.Item label="Ghi chú" name="note">
        <Input />
      </Form.Item>
      <button onClick={onCancel} type="button">Đóng</button>
    </Form>
  );
};

const renderHarness = () => {
  const onClose = vi.fn();
  render(
    <ConfigProvider theme={{ token: { motion: false } }}>
      <App>
        <Harness onClose={onClose} />
      </App>
    </ConfigProvider>,
  );
  return { onClose };
};

describe("useFormDiscardConfirm (L-11)", () => {
  it("closes immediately when no fields were touched", () => {
    const { onClose } = renderHarness();
    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks via AntD confirm modal when fields were edited and closes only after confirming", async () => {
    const { onClose } = renderHarness();
    fireEvent.change(screen.getByLabelText("Ghi chú"), { target: { value: "Đã sửa" } });
    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));

    const dialog = await screen.findByRole("dialog", { name: "Bỏ thay đổi?" });
    expect(dialog).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục sửa" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
    await screen.findByRole("dialog", { name: "Bỏ thay đổi?" });
    fireEvent.click(screen.getByRole("button", { name: "Bỏ thay đổi" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});
