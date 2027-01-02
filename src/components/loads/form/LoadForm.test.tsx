import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Button, Form, type FormInstance } from "antd";
import dayjs from "dayjs";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoadForm } from "@/components/loads/form/LoadForm";

vi.mock("@/components/forms/EntityPicker", () => ({
  EntityPicker: ({ id, resource, value, onChange }: { id?: string; resource: string; value?: string; onChange?: (next: string) => void }) => (
    <input data-testid={`picker-${resource}-${id ?? ""}`} id={id} onChange={(event) => onChange?.(event.target.value)} value={value ?? ""} />
  ),
}));
vi.mock("@/hooks/loads/useLoadQuote", () => ({
  useLoadQuote: () => ({ status: "incomplete", quote: null, previousQuote: null, missing: ["customer"], error: null, retry: vi.fn() }),
}));
vi.mock("@/hooks/routing/useRouteEstimate", () => ({ useRouteEstimate: () => ({ estimate: null, isLoading: false, isError: false }) }));
vi.mock("@/hooks/loads/useLoadCustomer", () => ({
  useLoadCustomer: ({ customerId }: { customerId: string }) =>
    customerId ? { name: "Minh Phát", contactName: "Lê Thu Hà", phone: "0909 123 456", taxId: null, notes: null } : {},
}));
vi.mock("@/components/loads/form/CustomerRouteSuggestion", () => ({ CustomerRouteSuggestion: () => null }));
vi.mock("@/components/loads/form/TerminalAddressAutofill", () => ({ TerminalAddressAutofill: () => null }));
vi.mock("@/components/forms/AddressCoordinateAutofill", () => ({ AddressCoordinateAutofill: () => null }));
vi.mock("@/components/map/TmsFlowMap", () => ({ TmsFlowMap: () => <div data-testid="map" /> }));
vi.mock("@refinedev/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@refinedev/core")>()),
  useCan: () => ({ data: { can: false } }),
}));

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const holder: { form?: FormInstance } = {};

function Harness({ initialValues, isEdit = false, onFinish }: { initialValues?: Record<string, unknown>; isEdit?: boolean; onFinish?: (values: Record<string, unknown>) => void }) {
  const [form] = Form.useForm();
  useEffect(() => {
    holder.form = form;
  }, [form]);
  return (
    <LoadForm
      form={form}
      initialValues={initialValues}
      isEdit={isEdit}
      onFinish={onFinish}
      renderActions={(isReady) => (
        <>
          <Button onClick={form.submit}>Lưu</Button>
          <Button disabled={!isReady}>Điều phối</Button>
        </>
      )}
    />
  );
}
const renderForm = (props: Parameters<typeof Harness>[0] = {}) =>
  render(<QueryClientProvider client={queryClient}><Harness {...props} /></QueryClientProvider>);
const save = () => fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
const fill = (values: Record<string, unknown>) => waitFor(() => holder.form!.setFieldsValue(values));

const complete = {
  customerId: "11111111-1111-1111-1111-111111111111",
  originAddressLine1: "25 Nguyễn Văn Linh",
  originAddressCity: "Hồ Chí Minh",
  originAddressState: "Hồ Chí Minh",
  originAddressZipCode: "700000",
  originLocationLatitude: 10.7769,
  originLocationLongitude: 106.7009,
  requestedPickupDate: dayjs("2026-12-20T08:00:00"),
  destinationAddressLine1: "100 Bạch Đằng",
  destinationAddressCity: "Hà Nội",
  destinationAddressState: "Hà Nội",
  destinationAddressZipCode: "100000",
  destinationLocationLatitude: 21.0285,
  destinationLocationLongitude: 105.8542,
  requestedDeliveryDate: dayjs("2026-12-22T08:00:00"),
  deliveryCostAmount: 6_800_000,
  distanceKm: 1650,
  items: [{ description: "Nước giải khát", quantity: 4, unit: "PALLET", kgEach: 800 }],
};

describe("LoadForm", () => {
  beforeEach(() => {
    delete holder.form;
  });

  it("một trang gồm khách và tuyến, hàng hóa, cước và ghi chú, tóm tắt; mặc định VND và Việt Nam", async () => {
    renderForm();
    for (const title of ["Khách và tuyến", "Hàng hóa", "Cước và ghi chú", "Tóm tắt đơn"]) {
      expect(screen.getByText(title)).toBeVisible();
    }
    await waitFor(() => expect(holder.form?.getFieldValue("deliveryCostCurrency")).toBe("VND"));
    expect(holder.form?.getFieldValue("originAddressCountry")).toBe("Việt Nam");
  });

  it("không cho gán xe hay container ở đây: xe do chuyến quyết định", async () => {
    renderForm();
    await waitFor(() => expect(holder.form).toBeDefined());
    expect(holder.form!.getFieldsValue()).not.toHaveProperty("assignedTruckId");
    expect(holder.form!.getFieldsValue()).not.toHaveProperty("containerId");
  });

  it("thiếu khách và hai điểm thì báo ngay dưới từng ô và không lưu", async () => {
    const onFinish = vi.fn();
    renderForm({ onFinish });
    save();
    expect(await screen.findByText("Chọn khách hàng.")).toBeInTheDocument();
    expect(screen.getByText("Chọn điểm lấy hàng hoặc nhập đủ địa chỉ.")).toBeInTheDocument();
    expect(screen.getByText("Chọn điểm giao hàng hoặc nhập đủ địa chỉ.")).toBeInTheDocument();
    expect(screen.getByText("Chọn ngày giờ lấy.")).toBeInTheDocument();
    expect(screen.getByText(/Chưa có cước\. Chờ báo giá/)).toBeInTheDocument();
    // Chưa nhập gì về địa chỉ thì không bung cả khối địa chỉ ra và không báo lỗi vĩ độ/kinh độ thô.
    expect(screen.getByTestId("load-stop-pickup-address")).not.toBeVisible();
    expect(screen.queryByText(/Vui lòng nhập vĩ độ|Vui lòng nhập kinh độ/i)).not.toBeInTheDocument();
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("địa chỉ thiếu một phần thì mở khối địa chỉ để thấy ô còn thiếu", async () => {
    renderForm();
    await fill({ ...complete, originAddressZipCode: undefined });
    save();
    await waitFor(() => expect(screen.getByTestId("load-stop-pickup-address")).toBeVisible());
    expect(await within(screen.getByTestId("load-stop-pickup-address")).findByText("Vui lòng nhập mã bưu chính")).toBeInTheDocument();
    expect(screen.getByTestId("load-stop-delivery-address")).not.toBeVisible();
  });

  it("địa chỉ không tìm được tọa độ thì mở khối địa chỉ để nhập tay", async () => {
    const onFinish = vi.fn();
    renderForm({ onFinish });
    await fill({ ...complete, destinationLocationLatitude: undefined, destinationLocationLongitude: undefined });
    save();
    expect(await screen.findByText(/Chưa tìm được tọa độ của địa chỉ này/)).toBeInTheDocument();
    expect(screen.getByTestId("load-stop-delivery-address")).toBeVisible();
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("chặn giờ giao trước giờ lấy", async () => {
    const onFinish = vi.fn();
    renderForm({ onFinish });
    await fill({ ...complete, requestedDeliveryDate: dayjs("2026-12-19T08:00:00") });
    save();
    expect(await screen.findByText("Giờ giao phải sau giờ lấy.")).toBeInTheDocument();
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("để trống tên đơn thì đặt theo tuyến, nhập tên thì giữ nguyên", async () => {
    const onFinish = vi.fn();
    renderForm({ onFinish });
    await fill(complete);
    // Báo giá đang giả là chưa đủ thông tin nên ô cước bị xóa; điền lại như khi có báo giá.
    await fill({ deliveryCostAmount: 6_800_000, distanceKm: 1650 });
    save();
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ name: "Hồ Chí Minh → Hà Nội" })));
    await fill({ name: "Lô điện tử" });
    save();
    await waitFor(() => expect(onFinish).toHaveBeenLastCalledWith(expect.objectContaining({ name: "Lô điện tử" })));
  });

  it("hiện người liên hệ của khách và nhắc khi khách chưa có mã số thuế", async () => {
    renderForm();
    await fill({ customerId: "c-1" });
    await waitFor(() => expect(screen.getByLabelText("Người liên hệ")).toHaveValue("Lê Thu Hà, 0909 123 456"));
    expect(screen.getByText(/Khách chưa có mã số thuế/)).toBeInTheDocument();
  });

  it("báo đủ điều kiện xếp xe khi mọi thông tin đã có", async () => {
    renderForm();
    await waitFor(() => expect(holder.form).toBeDefined());
    expect(screen.getByRole("button", { name: "Điều phối" })).toBeDisabled();
    await fill(complete);
    await fill({ deliveryCostAmount: 6_800_000 });
    await waitFor(() => expect(screen.getByRole("button", { name: "Điều phối" })).toBeEnabled());
    await fill({ items: [{ description: "Tủ trưng bày", quantity: 2, unit: "CRATE" }] });
    await waitFor(() => expect(screen.getByRole("button", { name: "Điều phối" })).toBeDisabled());
    expect(screen.getByText("Thiếu số kg của Tủ trưng bày")).toBeInTheDocument();
  });
});

describe("LoadForm hàng hóa", () => {
  it("cộng số kiện, kg và m³ của các dòng; dòng có số liệu thì bắt buộc có mô tả", async () => {
    renderForm();
    fireEvent.change(screen.getByLabelText("Số kiện"), { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText("Kg mỗi kiện"), { target: { value: "800" } });
    fireEvent.change(screen.getByLabelText("m³ mỗi kiện"), { target: { value: "1.8" } });
    expect(await screen.findByTestId("load-goods-total")).toHaveTextContent("Tổng 4 kiện, 3.200 kg, 7,2 m³");
    save();
    expect(await screen.findByText(/mô tả/i, { selector: ".ant-form-item-explain-error" })).toBeInTheDocument();
  });

  it("hàng nguy hiểm bắt buộc mã UN đúng định dạng", async () => {
    renderForm();
    expect(screen.queryByPlaceholderText("Ví dụ: UN1203")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Hàng nguy hiểm" }));
    const un = await screen.findByPlaceholderText("Ví dụ: UN1203");
    expect(screen.getByPlaceholderText("Ví dụ: 3 (chất lỏng dễ cháy)")).toBeInTheDocument();
    await expect(holder.form!.validateFields(["unNumber"])).rejects.toBeTruthy();
    fireEvent.change(un, { target: { value: "12" } });
    await expect(holder.form!.validateFields(["unNumber"])).rejects.toBeTruthy();
    fireEvent.change(un, { target: { value: "UN1203" } });
    await expect(holder.form!.validateFields(["unNumber"])).resolves.toEqual({ unNumber: "UN1203" });
  });

  it.each([
    ["Tổng trọng lượng", "weightKg"],
    ["Tổng thể tích", "volumeM3"],
  ])("khi sửa: gõ số vào '%s' thì form nhận kiểu number, không nhận số 0, cho để trống", async (label, field) => {
    renderForm({ isEdit: true });
    fireEvent.change(screen.getByLabelText(label), { target: { value: "12.5" } });
    expect(holder.form?.getFieldValue(field)).toBe(12.5);
    holder.form!.setFieldsValue({ [field]: 0 });
    await expect(holder.form!.validateFields([field])).rejects.toBeTruthy();
    holder.form!.setFieldsValue({ [field]: null });
    await expect(holder.form!.validateFields([field])).resolves.toEqual({ [field]: null });
  });

  it("cự ly (km) và cước chỉ đọc khi đang theo báo giá; setFieldsValue vẫn hiện số", async () => {
    renderForm();
    expect(screen.getByLabelText("Quãng đường tính cước")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Cước theo bảng giá")).toHaveAttribute("readonly");
    await fill({ distanceKm: 99.9 });
    await waitFor(() => expect(screen.getByLabelText("Quãng đường tính cước")).toHaveValue("99,9"));
  });

  it("L-09: đơn cũ có nguồn ngoài danh sách thì để ô trống, báo chọn lại và chặn lưu cho tới khi chọn nguồn hợp lệ", async () => {
    const onFinish = vi.fn();
    renderForm({ isEdit: true, initialValues: { ...complete, source: "LEGACY_IMPORT" }, onFinish });

    expect(screen.queryByText("LEGACY_IMPORT")).not.toBeInTheDocument();
    expect(screen.getByText(/Nguồn cũ không còn dùng, hãy chọn lại/i)).toBeInTheDocument();

    save();
    await waitFor(() => expect(onFinish).not.toHaveBeenCalled());
    expect((await screen.findAllByText(/Nguồn cũ không còn dùng, hãy chọn lại/i)).length).toBeGreaterThanOrEqual(1);

    await fill({ source: "MANUAL" });
    await waitFor(() => expect(screen.queryByTestId("enum-legacy-notice")).not.toBeInTheDocument());
  });

  it("L-08: khi sửa tuyến mà tên đơn đang tự sinh thì tự đổi tên theo tuyến mới", async () => {
    renderForm({
      isEdit: true,
      initialValues: {
        ...complete,
        name: "Hồ Chí Minh → Đà Nẵng",
        destinationAddressCity: "Đà Nẵng",
        destinationAddressState: "Đà Nẵng",
      },
    });
    await waitFor(() => expect(holder.form?.getFieldValue("name")).toBe("Hồ Chí Minh → Đà Nẵng"));

    await fill({ destinationAddressCity: "Hải Phòng", destinationAddressState: "Hải Phòng" });
    await waitFor(() => expect(holder.form?.getFieldValue("name")).toBe("Hồ Chí Minh → Hải Phòng"));
  });
});
