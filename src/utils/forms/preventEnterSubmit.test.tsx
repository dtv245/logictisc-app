import { fireEvent, render, screen } from "@testing-library/react";
import { Button, DatePicker, Form, Input } from "antd";
import { describe, expect, it, vi } from "vitest";

import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { DATE_DISPLAY_FORMAT } from "@/utils/forms/dateField";

describe("preventEnterSubmit (L-03)", () => {
  it("prevents implicit form submit when pressing Enter inside text or date inputs", () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onKeyDown={preventEnterSubmit} onSubmit={onSubmit}>
        <input aria-label="Tên" type="text" />
        <button type="submit">Lưu</button>
      </form>,
    );

    const input = screen.getByLabelText("Tên");
    const enterEvent = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    input.dispatchEvent(enterEvent);
    expect(enterEvent.defaultPrevented).toBe(true);

    // Enter trên nút Lưu vẫn giữ hành vi mặc định để gửi form.
    const button = screen.getByRole("button", { name: "Lưu" });
    const buttonEnter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    button.dispatchEvent(buttonEnter);
    expect(buttonEnter.defaultPrevented).toBe(false);
  });

  it("still accepts typed date on Enter inside AntD DatePicker without letting Enter submit the form", () => {
    const onFinish = vi.fn();
    const onFormSubmit = vi.fn();
    render(
      <div onSubmit={onFormSubmit}>
        <Form onFinish={onFinish} onKeyDown={preventEnterSubmit}>
          <Form.Item label="Hạn trả" name="dueDate">
            <DatePicker format={DATE_DISPLAY_FORMAT} />
          </Form.Item>
          <Form.Item label="Ghi chú" name="note">
            <Input />
          </Form.Item>
          <Button htmlType="submit" type="primary">Lưu</Button>
        </Form>
      </div>,
    );

    const dateInput = screen.getByLabelText("Hạn trả");
    fireEvent.mouseDown(dateInput);
    fireEvent.change(dateInput, { target: { value: "31/12/2026" } });
    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    dateInput.dispatchEvent(enter);

    expect(enter.defaultPrevented).toBe(true);
    expect(dateInput).toHaveValue("31/12/2026");
    expect(onFinish).not.toHaveBeenCalled();
  });
});
