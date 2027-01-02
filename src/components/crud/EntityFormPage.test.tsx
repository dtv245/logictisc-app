import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Button, Form, Input } from "antd";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EntityCreatePage, EntityEditPage } from "@/components/crud/EntityFormPage";
import type { EntityFormProps } from "@/types/crud/entityForm.types";

const state = vi.hoisted(() => ({
  onFinish: vi.fn(),
  record: { id: "c-1", name: "Minh Phát" } as Record<string, unknown> | undefined,
  reportError: vi.fn(),
  useFormOptions: undefined as
    | {
        errorNotification?: (error?: unknown) => unknown;
        onMutationError?: (error: unknown) => void;
        successNotification?: (data?: { data?: Record<string, unknown> }) => {
          message?: string;
          description?: string;
        };
      }
    | undefined,
}));

vi.mock("@refinedev/antd", () => ({
  useForm: (options: typeof state.useFormOptions) => {
    state.useFormOptions = options;
    const [form] = Form.useForm();
    return {
      form,
      formProps: {
        onFinish: state.onFinish,
        onValuesChange: vi.fn(),
      },
      queryResult: {
        data: state.record ? { data: state.record } : undefined,
        error: null,
        isFetching: false,
        refetch: vi.fn(),
      },
      saveButtonProps: { disabled: false, loading: false },
    };
  },
}));

vi.mock("@/hooks/crud/useResourceEditContract", () => ({
  useResourceEditContract: () => ({
    feedback: null,
    onValuesChange: vi.fn(),
    prepare: (values: Record<string, unknown>) => values,
    reportError: state.reportError,
  }),
}));

const SimpleForm = ({ form, initialValues, onFinish }: EntityFormProps) => (
  <Form form={form} initialValues={initialValues} onFinish={onFinish}>
    <Form.Item name="name">
      <Input aria-label="Tên" />
    </Form.Item>
    <Button htmlType="submit" type="primary">Lưu</Button>
  </Form>
);

describe("EntityFormPage (L-02, L-13)", () => {
  beforeEach(() => {
    state.onFinish.mockReset();
    state.reportError.mockReset();
    state.useFormOptions = undefined;
    state.record = { id: "c-1", name: "Minh Phát" };
  });

  it("sends only one create request on double-click and allows retry after error", async () => {
    let rejectFirst: (reason?: unknown) => void = () => undefined;
    state.onFinish
      .mockImplementationOnce(() => new Promise<void>((_, reject) => { rejectFirst = reject; }))
      .mockResolvedValueOnce({ data: { id: "c-2" } });

    render(
      <MemoryRouter>
        <EntityCreatePage Form={SimpleForm} resource="customers" title="Thêm khách" />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Tên"), { target: { value: "Khách A" } });
    const submit = screen.getByRole("button", { name: "Lưu" });
    fireEvent.click(submit);
    await waitFor(() => expect(state.onFinish).toHaveBeenCalledTimes(1));
    // Lần bấm thứ hai đến trước khi nút bị khóa bởi state mới.
    fireEvent.click(submit);
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(state.onFinish).toHaveBeenCalledTimes(1);

    rejectFirst(new Error("500"));
    await new Promise((resolve) => setTimeout(resolve, 30));
    fireEvent.click(submit);
    await waitFor(() => expect(state.onFinish).toHaveBeenCalledTimes(2));
  });

  it("sends only one update request on double-click in EntityEditPage", async () => {
    let resolveFirst: () => void = () => undefined;
    state.onFinish.mockImplementationOnce(() => new Promise<void>((resolve) => { resolveFirst = resolve; }));

    render(
      <MemoryRouter>
        <EntityEditPage
          Form={SimpleForm}
          nameOf={(r) => String(r.name ?? "")}
          resource="customers"
          titleOf={(name) => `Sửa ${name}`}
        />
      </MemoryRouter>,
    );

    const submit = screen.getByRole("button", { name: "Lưu" });
    fireEvent.click(submit);
    await waitFor(() => expect(state.onFinish).toHaveBeenCalledTimes(1));
    fireEvent.click(submit);

    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(state.onFinish).toHaveBeenCalledTimes(1);
    resolveFirst();
  });

  it("L-13: suppresses corner toast for field errors and version conflict, and sends single-sentence success toast", () => {
    render(
      <MemoryRouter>
        <EntityEditPage
          Form={SimpleForm}
          fieldErrorsOf={(error) => (error.code === "DUPLICATE_CODE" ? { name: ["Trùng mã"] } : {})}
          nameOf={(r) => String(r.name ?? "")}
          resource="trucks"
          titleOf={(name) => `Sửa ${name}`}
        />
      </MemoryRouter>,
    );

    const opts = state.useFormOptions!;
    // Lỗi ô từ backend hoặc fieldErrorsOf không bật toast góc, không đẩy lên contract.reportError.
    const fieldErr = { statusCode: 400, code: "DUPLICATE_CODE", message: "dup" };
    expect(opts.errorNotification?.(fieldErr)).toBe(false);
    opts.onMutationError?.(fieldErr);
    expect(state.reportError).not.toHaveBeenCalled();

    // Lỗi sửa trùng 409 VERSION_CONFLICT không bật toast góc, chỉ đẩy vào hộp so sánh contract.reportError.
    const conflictErr = { statusCode: 409, code: "VERSION_CONFLICT", message: "stale" };
    expect(opts.errorNotification?.(conflictErr)).toBe(false);
    opts.onMutationError?.(conflictErr);
    expect(state.reportError).toHaveBeenCalledWith(conflictErr);

    // Lỗi chung bật một toast góc, không đẩy thêm vào contract.reportError.
    state.reportError.mockClear();
    const serverErr = { statusCode: 500, code: "INTERNAL_ERROR", message: "boom" };
    expect(opts.errorNotification?.(serverErr)).toBeTruthy();
    opts.onMutationError?.(serverErr);
    expect(state.reportError).not.toHaveBeenCalled();

    // Thông báo thành công một câu, không có description "Thao tác thành công".
    const success = opts.successNotification?.({ data: { licensePlate: "51C-123.45" } });
    expect(success?.message).toBe("Đã cập nhật xe 51C-123.45");
    expect(success?.description).toBeUndefined();
  });
});
