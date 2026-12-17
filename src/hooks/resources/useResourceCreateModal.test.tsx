import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useResourceCreateModal } from "@/hooks/resources/useResourceCreateModal";
import type { ApiError } from "@/types/api.types";

type Props = {
  resource: string;
  onMutationSuccess: (data: { data?: { id: string } }) => void;
  successNotification: () => { key: string; message: string };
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
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/hooks/useDiscardConfirm", () => ({ useDiscardConfirm: () => ({ onCancel: vi.fn() }) }));
vi.mock("@/lib/apiErrorNotification", () => ({
  createApiErrorNotification: (_e: unknown, _t: unknown, options: { key: string }) => ({ key: options.key }),
}));

const conflict = { statusCode: 409, message: "exists" } as ApiError;
const fieldError = { statusCode: 400, message: "bad", errors: { code: ["taken"] } } as ApiError;

beforeEach(() => {
  mocks.props = undefined;
  mocks.form.setFields.mockClear();
  mocks.form.submit.mockClear();
  mocks.show.mockClear();
  mocks.formLoading = false;
});

describe("useResourceCreateModal", () => {
  it("wires the resource, form id and notification keys", () => {
    const { result } = renderHook(() => useResourceCreateModal({ resource: "terminals", resourceLabel: "Cảng" }));
    expect(mocks.props?.resource).toBe("terminals");
    expect(result.current.formId).toBe("create-terminals-form");
    expect(mocks.props?.successNotification().key).toBe("create-terminals");
    expect(mocks.props?.errorNotification(conflict)).toEqual({ key: "create-terminals" });
    expect(result.current.frameProps.maskClosable).toBe(false);
  });

  it("calls onSuccess on every success and onCreated only with data", () => {
    const onSuccess = vi.fn();
    const onCreated = vi.fn();
    renderHook(() => useResourceCreateModal({ resource: "payments", resourceLabel: "x", onSuccess, onCreated }));
    mocks.props?.onMutationSuccess({});
    mocks.props?.onMutationSuccess({ data: { id: "p1" } });
    expect(onSuccess).toHaveBeenCalledTimes(2);
    expect(onCreated).toHaveBeenCalledOnce();
    expect(onCreated).toHaveBeenCalledWith({ id: "p1" });
  });

  it("keeps field errors and errors shown in the form out of toasts", () => {
    renderHook(() =>
      useResourceCreateModal({
        resource: "terminals",
        resourceLabel: "x",
        isShownInForm: (error) => error.statusCode === 409,
      }),
    );
    expect(mocks.props?.errorNotification(fieldError)).toBe(false);
    expect(mocks.props?.errorNotification(conflict)).toBe(false);
  });

  it("runs onError, then applies backend field errors to the form", () => {
    const onError = vi.fn();
    renderHook(() => useResourceCreateModal({ resource: "trucks", resourceLabel: "x", onError }));
    mocks.props?.onMutationError(fieldError);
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
