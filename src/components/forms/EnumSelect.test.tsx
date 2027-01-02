import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Button, Form } from "antd";
import { describe, expect, it, vi } from "vitest";

import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";

const OPTIONS = [
  { label: "Nhập tay", value: "MANUAL" },
  { label: "EDI", value: "EDI" },
] as const;

describe("EnumSelect (L-09)", () => {
  it("hides unknown legacy enum codes, shows a prompt, and blocks submit until reselected", async () => {
    const onFinish = vi.fn();
    render(
      <Form initialValues={{ source: "UNKNOWN_LEGACY" }} onFinish={onFinish}>
        <Form.Item
          label="Nguồn đơn"
          name="source"
          rules={[
            { message: "Chọn nguồn đơn.", required: true },
            allowedEnumRule(["MANUAL", "EDI"], "Nguồn cũ không còn dùng, hãy chọn lại."),
          ]}
        >
          <EnumSelect legacyMessage="Nguồn cũ không còn dùng, hãy chọn lại." options={OPTIONS} placeholder="Chọn nguồn" />
        </Form.Item>
        <Button htmlType="submit">Lưu</Button>
      </Form>,
    );

    expect(screen.queryByText("UNKNOWN_LEGACY")).not.toBeInTheDocument();
    expect(screen.getByTestId("enum-legacy-notice")).toHaveTextContent("Nguồn cũ không còn dùng, hãy chọn lại.");

    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(onFinish).not.toHaveBeenCalled());

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Nguồn đơn" }));
    fireEvent.click(await screen.findByTitle("Nhập tay"));
    await waitFor(() => expect(screen.queryByTestId("enum-legacy-notice")).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith({ source: "MANUAL" }));
  });
});
