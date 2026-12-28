/**
 * Lỗi field từ backend phải hiện **tại field**, không chỉ một toast chung.
 *
 * Trang thêm (`EntityCreatePage`), trang sửa (`EntityEditPage`) và popup thêm (`useResourceCreateModal`)
 * tự nối `onMutationError` riêng, nên phủ cả ba: sửa một nơi rồi quên nơi còn lại là đúng kiểu hỏng
 * mà file này tồn tại để chặn.
 *
 * Test đi qua đường thật: render form khách hàng, bắt lấy `onMutationError` mà component truyền cho
 * Refine, gọi nó bằng một `ApiError` giống lỗi Spring trả về, rồi khẳng định antd hiện message ở
 * field tương ứng. Mock chỉ thay Refine runtime; form instance là antd thật.
 */

import { AntdLocaleProvider } from "@/components/layout/AntdLocaleProvider";
import { EntityCreatePage, EntityEditPage } from "@/components/crud/EntityFormPage";
import { CustomerCreateModal } from "@/components/customers/CustomerCreateModal";
import { CustomerForm } from "@/components/customers/CustomerForm";
import { initializeAppI18n } from "@/locales";
import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { ApiError } from "@/types/api.types";
import type { OpenNotificationParams } from "@refinedev/core";
import { ApiHttpError } from "@/lib/httpError";

/** `onMutationError` mà component truyền xuống hook của Refine. */
const captured = vi.hoisted(() => ({
  errorNotification: undefined as ((error?: ApiError) => OpenNotificationParams) | undefined,
  onMutationError: undefined as
    | ((error: unknown, variables: unknown, context: unknown) => void)
    | undefined,
}));

vi.mock("@refinedev/antd", async () => {
  const { Form: AntdForm } = await import("antd");

  // Form instance thật của antd để `setFields` có tác dụng thật.
  // Tên bắt đầu bằng `use` vì thân hàm gọi `useForm` — đây là hook, không phải hàm thường.
  const useFormInstance = (onMutationError: typeof captured.onMutationError) => {
    captured.onMutationError = onMutationError;
    const [form] = AntdForm.useForm();
    return form;
  };

  return {
    useSelect: () => ({ selectProps: {} }),
    useForm: (props: { onMutationError?: typeof captured.onMutationError; errorNotification?: typeof captured.errorNotification }) => {
      captured.errorNotification = props.errorNotification;
      const form = useFormInstance(props.onMutationError);
      return {
        form,
        formProps: { form },
        queryResult: { data: { data: { id: "c1", name: "Minh Phát", status: "active" } }, isLoading: false },
        saveButtonProps: {},
      };
    },
    useModalForm: (props: { onMutationError?: typeof captured.onMutationError; errorNotification?: typeof captured.errorNotification }) => {
      captured.errorNotification = props.errorNotification;
      const form = useFormInstance(props.onMutationError);
      return {
        form,
        formLoading: false,
        formProps: { form },
        modalProps: { open: true },
        show: vi.fn(),
      };
    },
  };
});

let i18n: Awaited<ReturnType<typeof initializeAppI18n>>;

beforeAll(async () => {
  i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
});

beforeEach(() => {
  captured.onMutationError = undefined;
  captured.errorNotification = undefined;
});

/** Lỗi 400 đúng hình dạng `ApiHttpError` mà tầng transport dựng ra. */
const validationError = (errors: Record<string, string[]>): ApiError =>
  ({
    errors,
    message: "Dữ liệu không hợp lệ",
    statusCode: 400,
  }) as ApiError;

const renderInApp = async (node: ReactNode) => {
  render(
    <I18nextProvider i18n={i18n}>
      <AntdLocaleProvider>
        <MemoryRouter>{node}</MemoryRouter>
      </AntdLocaleProvider>
    </I18nextProvider>,
  );

  // Form phải render xong trước khi `setFields` có field để gắn lỗi vào.
  await screen.findByLabelText("Tên khách hàng");
};

const fireMutationError = (error: ApiError) => {
  act(() => {
    captured.onMutationError?.(error, {}, {});
  });
};

/**
 * Một ca cho mỗi form. `render` phải chờ form hiện ra rồi mới bắn lỗi, nên mỗi ca tự
 * gọi `renderInApp` với component của mình.
 */
const forms: ReadonlyArray<{
  name: string;
  render: () => Promise<void>;
}> = [
  {
    name: "EntityEditPage",
    render: () =>
      renderInApp(
        <EntityEditPage Form={CustomerForm} nameOf={({ name }) => String(name)} resource="customers" titleOf={(name) => `Sửa ${name}`} />,
      ),
  },
  {
    name: "EntityCreatePage",
    render: () => renderInApp(<EntityCreatePage Form={CustomerForm} resource="customers" title="Thêm khách hàng" />),
  },
  {
    name: "CustomerCreateModal",
    render: () => renderInApp(<CustomerCreateModal trigger={() => null} />),
  },
];

describe.each(forms)("$name — lỗi field từ backend", ({ render: renderForm }) => {
  it("truyền `onMutationError` cho Refine", async () => {
    await renderForm();

    // Không có dòng này thì mọi khẳng định bên dưới đều vô nghĩa.
    expect(captured.onMutationError).toBeTypeOf("function");
  });

  it("hiện message của backend ngay tại field lỗi", async () => {
    await renderForm();

    fireMutationError(validationError({ name: ["Tên không được để trống"] }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });

    expect(
      await screen.findByText("Tên không được để trống", undefined, { timeout: 5000 }),
    ).toBeInTheDocument();
  });

  it("gắn được nhiều field cùng lúc", async () => {
    await renderForm();

    fireMutationError(
      validationError({
        email: ["Email không đúng định dạng"],
        name: ["Tên không được để trống"],
      }),
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });

    expect(
      await screen.findByText("Tên không được để trống", undefined, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Email không đúng định dạng", undefined, { timeout: 5000 }),
    ).toBeInTheDocument();
  });

  it("không làm gì khi lỗi không kèm `errors[]`", async () => {
    await renderForm();

    // Lỗi 500 hoặc lỗi mạng: `errors` là undefined, không được để `setFields` ném ra.
    expect(() =>
      fireMutationError({
        message: "Lỗi hệ thống",
        statusCode: 500,
      } as ApiError),
    ).not.toThrow();

    expect(screen.getByLabelText("Tên khách hàng")).toBeInTheDocument();
  });
});

describe.each(forms.slice(0, 1))("$name — error notification callback", ({ render: renderForm }) => {
  const notify = (message: string) => captured.errorNotification?.(
    new ApiHttpError({ statusCode: 409, code: "PAYMENT_EXCEEDS_INVOICE_BALANCE", message, requestId: "backend-request" }),
  );

  it("giữ câu cụ thể của backend khi câu đó cùng ngôn ngữ với giao diện", async () => {
    await renderForm();
    const message = "Hóa đơn 401: số tiền 1500 vượt quá số dư còn lại 1000.";
    expect(notify(message)).toEqual(expect.objectContaining({ type: "error", description: message }));
  });

  it("dịch theo mã khi câu của backend khác ngôn ngữ với giao diện", async () => {
    await renderForm();
    expect(notify("Invoice 401: amount 1500 exceeds remaining balance 1000.")).toEqual(
      expect.objectContaining({ type: "error", description: i18n.t("contractErrors.PAYMENT_EXCEEDS_INVOICE_BALANCE") }),
    );
  });
});
