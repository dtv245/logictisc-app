import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Form, type FormInstance } from "antd";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { geocodeAddressCoordinates } from "@/api/loads/geocode.api";
import { TerminalForm } from "@/components/terminals/TerminalForm";
import type { EntityFormProps } from "@/types/crud/entityForm.types";

vi.mock("@/api/loads/geocode.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/loads/geocode.api")>()),
  geocodeAddressCoordinates: vi.fn(),
}));

let formApi: FormInstance;
const FormHarness = (props: Omit<EntityFormProps, "form">) => {
  const [form] = Form.useForm();
  useEffect(() => {
    formApi = form;
  }, [form]);
  return <TerminalForm form={form} {...props} />;
};

const save = () => fireEvent.submit(document.querySelector("form")!);
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const catLai = {
  name: "Cảng Cát Lái",
  code: "VNSGN",
  countryCode: "VN",
  type: "SEA_PORT",
  notes: "Khu vực cổng A",
  addressLine1: "Nguyễn Thị Định",
  addressCity: "Thủ Đức",
  addressState: "Hồ Chí Minh",
  addressZipCode: "700000",
  addressCountry: "VN",
  latitude: 10.76,
  longitude: 106.78,
  workingHoursOpen: "07:30:00",
};

describe("TerminalForm", () => {
  beforeEach(() => vi.mocked(geocodeAddressCoordinates).mockReset().mockResolvedValue(null));

  it("chia nhóm và dùng khối địa chỉ chung", () => {
    render(<FormHarness />);

    ["Thông tin chung", "Địa chỉ", "Giờ mở cửa"].forEach((title) =>
      expect(screen.getByText(title)).toBeInTheDocument());
    ["Tên địa điểm", "Mã UN/LOCODE", "Quốc gia của mã", "Loại", "Địa chỉ dòng 1",
      "Quốc gia", "Tỉnh / Bang", "Phường, xã, thành phố", "Mã bưu chính", "Mở cửa lúc", "Đóng cửa lúc"].forEach((label) =>
      expect(screen.getByLabelText(label)).toBeInTheDocument());
  });

  it("báo lỗi ở từng ô bắt buộc còn trống và mã sai định dạng", async () => {
    const onFinish = vi.fn();
    render(<FormHarness onFinish={onFinish} />);

    type("Mã UN/LOCODE", "vn1");
    save();

    await waitFor(() => expect(screen.getByText("Nhập tên địa điểm.")).toBeInTheDocument());
    ["Chọn loại địa điểm.", "Mã phải đúng 5 chữ cái, ví dụ VNSGN.", "Vui lòng nhập địa chỉ",
      "Vui lòng nhập tỉnh / bang", "Vui lòng nhập phường, xã hoặc thành phố", "Vui lòng nhập mã bưu chính"].forEach((message) =>
      expect(screen.getByText(message)).toBeInTheDocument());
    expect(onFinish).not.toHaveBeenCalled();

    type("Mã UN/LOCODE", "VNSGNX");
    save();
    expect(await screen.findByText("Mã tối đa 5 ký tự.")).toBeInTheDocument();
  });

  it("hiện tên quốc gia nhưng gửi mã hai chữ như backend lưu", async () => {
    const onFinish = vi.fn();
    render(<FormHarness onFinish={onFinish} />);
    await waitFor(() => expect(screen.getByLabelText("Quốc gia")).toHaveValue("Việt Nam"));

    type("Tên địa điểm", " Cảng Cát Lái ");
    type("Mã UN/LOCODE", "vnsgn");
    act(() => formApi.setFieldValue("type", "SEA_PORT"));
    type("Địa chỉ dòng 1", "Nguyễn Thị Định");
    type("Tỉnh / Bang", "Hồ Chí Minh");
    type("Phường, xã, thành phố", "Thủ Đức");
    type("Mã bưu chính", "700000");
    save();

    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0]?.[0]).toMatchObject({
      name: "Cảng Cát Lái",
      code: "VNSGN",
      countryCode: "VN",
      type: "SEA_PORT",
      notes: null,
      addressLine1: "Nguyễn Thị Định",
      addressLine2: null,
      addressCity: "Thủ Đức",
      addressState: "Hồ Chí Minh",
      addressZipCode: "700000",
      addressCountry: "VN",
      workingHoursOpen: null,
      workingHoursClose: null,
    });
  });

  it("tự điền tọa độ theo địa chỉ", async () => {
    vi.mocked(geocodeAddressCoordinates).mockResolvedValue({ latitude: 10.7626, longitude: 106.7902 });
    render(<FormHarness />);

    type("Địa chỉ dòng 1", "Nguyễn Thị Định");
    type("Tỉnh / Bang", "Hồ Chí Minh");
    type("Phường, xã, thành phố", "Thủ Đức");

    await waitFor(() => expect(formApi.getFieldValue("latitude")).toBe(10.7626), { timeout: 3000 });
    expect(formApi.getFieldValue("longitude")).toBe(106.7902);
  });

  it("không gửi khi quốc gia không có trong danh sách", async () => {
    const onFinish = vi.fn();
    render(<FormHarness initialValues={{ ...catLai, addressCountry: "Atlantis" }} isEdit onFinish={onFinish} />);
    save();

    expect(await screen.findByText("Chọn quốc gia trong danh sách.")).toBeInTheDocument();
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("sửa bến bãi: nạp đủ dữ liệu và lưu lại đúng như cũ khi không đổi gì", async () => {
    const onFinish = vi.fn();
    render(<FormHarness initialValues={catLai} isEdit onFinish={onFinish} />);

    await waitFor(() => expect(screen.getByLabelText("Quốc gia")).toHaveValue("Việt Nam"));
    expect(screen.getByLabelText("Mở cửa lúc")).toHaveValue("07:30");
    expect(screen.getByRole("button", { name: "Lưu thay đổi" })).toBeInTheDocument();

    save();
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0]?.[0]).toEqual({ ...catLai, addressLine2: null, workingHoursClose: null });
  });
});
