import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Form } from "antd";
import { describe, expect, it, vi } from "vitest";
import { FormFooterBar } from "@/components/forms/FormFooterBar";

describe("FormFooterBar", () => {
  // In a browser both handlers run and every save is sent twice; jsdom merges them, so check the cause.
  it("lets the submit button submit the form without also running Refine's onClick", async () => {
    const onFinish = vi.fn();
    const onClick = vi.fn();
    render(<Form onFinish={onFinish}><FormFooterBar saveText="Save" saveButtonProps={{ onClick }} /></Form>);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("keeps onClick for a plain button, such as the wizard's Next", () => {
    const onClick = vi.fn();
    render(<FormFooterBar saveText="Next" saveButtonProps={{ htmlType: "button", onClick }} />);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
