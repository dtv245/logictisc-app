import { render, screen } from "@testing-library/react";
import i18n from "i18next";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { initializeAppI18n } from "@/locales";

const state = vi.hoisted(() => ({
  record: undefined as Record<string, unknown> | undefined,
  // LoadEdit đổi dặm/lbs/ft³ của bản ghi sang km/kg/m³ qua form.setFieldsValue.
  form: { setFieldsValue: () => undefined },
}));

vi.mock("@refinedev/antd", () => ({
  Edit: ({ children, title }: { children: ReactNode; title: ReactNode }) => (
    <section><h1>{title}</h1>{children}</section>
  ),
  useForm: () => ({
    form: state.form,
    formProps: {},
    saveButtonProps: {},
    queryResult: { isLoading: false, data: { data: state.record } },
  }),
}));
vi.mock("@/components/resources/useResourceEditContract", () => ({
  useResourceEditContract: () => ({ feedback: null, prepare: (values: unknown) => values, reportError: vi.fn() }),
}));
vi.mock("@/components/loads/form/LoadForm", () => ({
  LoadForm: () => <form data-testid="load-form" />,
}));

import { LoadEdit } from "@/pages/loads/edit";

const renderEdit = () =>
  render(
    <MemoryRouter>
      <I18nextProvider i18n={i18n}>
        <LoadEdit />
      </I18nextProvider>
    </MemoryRouter>,
  );

describe("LoadEdit", () => {
  beforeAll(async () => {
    await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
  });

  beforeEach(() => {
    state.record = undefined;
  });

  it.each(["DELIVERED", "CANCELLED", "COMPLETED"])("blocks editing a load in final status %s", (status) => {
    state.record = { id: "load-1", status };

    renderEdit();

    expect(screen.getByTestId("load-immutable-alert")).toHaveTextContent(`trạng thái ${status}`);
    expect(screen.queryByTestId("load-form")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Xem chi tiết đơn hàng/ })).toHaveAttribute("href", "/loads/show/load-1");
  });

  it("renders the form for a load that can still change", () => {
    state.record = { id: "load-2", status: "ASSIGNED" };

    renderEdit();

    expect(screen.getByTestId("load-form")).toBeInTheDocument();
    expect(screen.queryByTestId("load-immutable-alert")).not.toBeInTheDocument();
  });
});
