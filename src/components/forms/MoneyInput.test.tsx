import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MoneyInput, type MoneyInputProps } from "@/components/forms/MoneyInput";
import { setTestLocale } from "@/tests/testLocale";

const onChange = vi.fn();

/** Giữ giá trị như `Form.Item`: ô luôn nhận lại đúng số vừa báo ra. */
const Harness = (props: MoneyInputProps) => {
  const [value, setValue] = useState<MoneyInputProps["value"]>(props.value ?? null);
  return (
    <MoneyInput
      {...props}
      onChange={(next) => {
        onChange(next);
        setValue(next);
      }}
      value={value}
    />
  );
};

const input = () => screen.getByRole<HTMLInputElement>("spinbutton");
const type = (text: string) => fireEvent.change(input(), { target: { value: text } });

afterEach(async () => {
  onChange.mockClear();
  await setTestLocale("vi");
});

describe("MoneyInput", () => {
  it("mặc định là VND, tách hàng nghìn bằng dấu chấm và không có phần lẻ", () => {
    render(<Harness value={1500000} />);
    expect(input()).toHaveValue("1.500.000");
    expect(screen.getByText("VND")).toBeInTheDocument();

    type("2500000");
    expect(onChange).toHaveBeenLastCalledWith(2500000);
    expect(input()).toHaveValue("2.500.000");

    type("2.500.000,6");
    fireEvent.blur(input());
    expect(onChange).toHaveBeenLastCalledWith(2500001);
    expect(input()).toHaveValue("2.500.001");
  });

  it("giữ dấu phẩy đang gõ dở rồi mới nhận phần thập phân", () => {
    render(<Harness currency="USD" />);
    type("12");
    type("12,");
    expect(input()).toHaveValue("12,");
    type("12,0");
    expect(input()).toHaveValue("12,0");
    type("12,05");
    expect(onChange).toHaveBeenLastCalledWith(12.05);
    expect(input()).toHaveValue("12,05");
  });

  it("đơn giá hiện rõ tính trên đơn vị nào", () => {
    render(<Harness per="km" value={3000} />);
    expect(screen.getByText("VND/km")).toBeInTheDocument();
  });

  it("xóa trắng ô trả về null", () => {
    render(<Harness value={500} />);
    type("");
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(input()).toHaveValue("");
  });

  it("stringMode giữ nguyên chuỗi thập phân", () => {
    render(<Harness currency="USD" stringMode />);
    type("18,25");
    expect(onChange).toHaveBeenLastCalledWith("18.25");
  });

  it("theo cách viết số của giao diện tiếng Anh", async () => {
    await setTestLocale("en");
    render(<Harness currency="USD" value={1234.5} />);
    expect(input()).toHaveValue("1,234.5");
  });
});
