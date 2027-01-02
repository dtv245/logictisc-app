import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useResourceCreateModal } from "@/hooks/crud/useResourceCreateModal";
import type { ApiError } from "@/types/api.types";

type Props = {
  resource: string;
  onMutationSuccess: (data: { data?: Record<string, unknown> }) => void;
  successNotification: (data?: { data?: Record<string, unknown> }) => {
    key: string;
    message: string;
    description?: string;
  };
  errorNotification: (error?: ApiError) => unknown;
  onMutationError: (error: ApiError) => void;
};

const mocks = vi.hoisted(() => ({
  props: undefined as Props | undefined,
  form: { setFields: vi.fn(), submit: vi.fn(), scrollToField: vi.fn(), getFieldInstance: vi.fn() },
  show: vi.fn(),
  close: vi.fn(),
  formLoading: false,
}));

vi.mock("@refinedev/antd", () => ({
  useModalForm: (props: Props) => {
    mocks.props = props;
    return {
      form: mocks.form,
      formProps: {},
      formLoading: mocks.formLoading,
      modalProps: { open: true },
      show: mocks.show,
      close: mocks.close,
    };
  },
}));
vi.mock("@refinedev/core", () => ({ useWarnAboutChange: () => ({ warnWhen: true }) }));
vi.mock("@/hooks/ui/useDiscardConfirm", () => ({ useDiscardConfirm: () => ({ onCancel: vi.fn() }) }));

const conflict = { statusCode: 409, message: "exists" } as ApiError;
const serverError = { statusCode: 500, code: "INTERNAL_ERROR", message: "boom" } as ApiError;
const fieldError = { statusCode: 400, message: "bad", errors: { code: ["taken"] } } as ApiError;

beforeEach(() => {
  mocks.props = undefined;
  mocks.form.setFields.mockClear();
  mocks.form.submit.mockClear();
  mocks.show.mockClear();
  mocks.formLoading = false;
});

describe("useResourceCreateModal", () => {
  it("wires the resource, form id, single-sentence success toast, and suppresses corner error toasts (C-08, L-13)", () => {
    const { result } = renderHook(() => useResourceCreateModal({ resource: "trucks", resourceLabel: "Xe" }));
    expect(mocks.props?.resource).toBe("trucks");
    expect(result.current.formId).toBe("create-trucks-form");

    const notice = mocks.props?.successNotification({ data: { licensePlate: "51C-123.45" } });
    expect(notice?.key).toBe("create-trucks");
    expect(notice?.message).toBe("Đã thêm xe 51C-123.45");
    expect(notice?.description).toBeUndefined();

    // C-08: lỗi hộp hiện ngay trong hộp (Alert hoặc dưới ô), không bật thêm thông báo góc.
    expect(mocks.props?.errorNotification(serverError)).toBe(false);
    expect(result.current.frameProps.maskClosable).toBe(false);
  });

  it("shows general modal errors in frameProps.errorAlert without duplicating field errors (C-08)", () => {
    const { result } = renderHook(() =>
      useResourceCreateModal({
        resource: "terminals",
        resourceLabel: "Kho bãi",
        isShownInForm: (error) => error.statusCode === 409,
      }),
    );

    act(() => mocks.props?.onMutationError(fieldError));
    expect(result.current.frameProps.errorAlert).toBeNull();

    act(() => mocks.props?.onMutationError(conflict));
    expect(result.current.frameProps.errorAlert).toBeNull();

    act(() => mocks.props?.onMutationError(serverError));
    expect(result.current.frameProps.errorAlert).toBeTruthy();

    act(() => result.current.show());
    expect(result.current.frameProps.errorAlert).toBeNull();
  });

  it("calls onSuccess on every success and onCreated only with data", () => {
    const onSuccess = vi.fn();
    const onCreated = vi.fn();
    renderHook(() => useResourceCreateModal({ resource: "payments", resourceLabel: "x", onSuccess, onCreated }));
    act(() => mocks.props?.onMutationSuccess({}));
    act(() => mocks.props?.onMutationSuccess({ data: { id: "p1" } }));
    expect(onSuccess).toHaveBeenCalledTimes(2);
    expect(onCreated).toHaveBeenCalledOnce();
    expect(onCreated).toHaveBeenCalledWith({ id: "p1" });
  });

  it("runs onError, then applies backend field errors to the form", () => {
    const onError = vi.fn();
    renderHook(() => useResourceCreateModal({ resource: "trucks", resourceLabel: "x", onError }));
    act(() => mocks.props?.onMutationError(fieldError));
    expect(onError).toHaveBeenCalledWith(fieldError, mocks.form);
    expect(mocks.form.setFields).toHaveBeenCalled();
  });

  it("runs onShow before opening, and does not submit while saving", () => {
    const onShow = vi.fn();
    const { result } = renderHook(() => useResourceCreateModal({ resource: "customers", resourceLabel: "x", onShow }));
    act(() => result.current.show());
    expect(onShow).toHaveBeenCalledOnce();
    expect(mocks.show).toHaveBeenCalledOnce();
    result.current.frameProps.onOk();
    expect(mocks.form.submit).toHaveBeenCalledOnce();
    mocks.formLoading = true;
    const { result: saving } = renderHook(() => useResourceCreateModal({ resource: "customers", resourceLabel: "x" }));
    saving.current.frameProps.onOk();
    expect(mocks.form.submit).toHaveBeenCalledOnce();
  });
});
