import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import { describe, expect, it, vi } from "vitest";

import { RejectSuggestionModal } from "@/components/tms-flow/RejectSuggestionModal";

const renderModal = (props: Partial<Parameters<typeof RejectSuggestionModal>[0]> = {}) => {
  const onClose = vi.fn();
  const onSubmit = vi.fn();
  render(
    <ConfigProvider theme={{ token: { motion: false } }}>
      <App>
        <RejectSuggestionModal
          isSaving={false}
          onClose={onClose}
          onSubmit={onSubmit}
          open
          truckNumber="51C-482.16"
          {...props}
        />
      </App>
    </ConfigProvider>,
  );
  return { onClose, onSubmit };
};

describe("RejectSuggestionModal", () => {
  it("requires selecting a reason, requires note for 'other', and submits composed reason", async () => {
    const { onSubmit } = renderModal();
    const dialog = await screen.findByRole("dialog");
    const submitBtn = document.querySelector(".resource-form-modal__submit-btn") as HTMLButtonElement;
    expect(submitBtn).toBeDisabled();

    // Chọn "Khác" mà không ghi chú thì chặn gửi.
    const radios = within(dialog).getAllByRole("radio");
    fireEvent.click(radios[radios.length - 1]);
    expect(submitBtn).toBeEnabled();
    fireEvent.click(submitBtn);
    await waitFor(() => expect(onSubmit).not.toHaveBeenCalled());

    fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: "Xe đang bảo dưỡng" } });
    fireEvent.click(submitBtn);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith("Xe đang bảo dưỡng"));
  });

  it("shows backend field errors inline on the note field", async () => {
    const onSubmit = vi.fn().mockRejectedValue({
      statusCode: 400,
      errors: { reason: ["Lý do chưa rõ ràng"] },
    });
    renderModal({ onSubmit });
    const dialog = await screen.findByRole("dialog");

    fireEvent.click(within(dialog).getAllByRole("radio")[0]);
    fireEvent.click(document.querySelector(".resource-form-modal__submit-btn") as HTMLButtonElement);

    expect(await within(dialog).findByText("Lý do chưa rõ ràng")).toBeInTheDocument();
  });
});
