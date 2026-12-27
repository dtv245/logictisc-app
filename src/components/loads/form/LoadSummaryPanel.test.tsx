/** Phần tóm tắt chỉ đọc form: cự ly và cước do phần cước điền theo báo giá máy chủ. */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Form, InputNumber } from "antd";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoadSummaryPanel } from "@/components/loads/form/LoadSummaryPanel";
import type { ShipmentRoute } from "@/hooks/tms-flow/useShipmentRoute";

const route = vi.hoisted(() => ({ current: {} as Partial<ShipmentRoute>, asked: undefined as unknown }));
vi.mock("@/hooks/tms-flow/useShipmentRoute", () => ({
  useShipmentRoute: (ends: unknown) => {
    route.asked = ends;
    return { routeCoordinates: [], distanceMeters: null, durationSeconds: null, isLoading: false, isError: false, isFallbackStraightLine: false, ...route.current };
  },
}));
vi.mock("@/components/map/TmsFlowMap", () => ({ TmsFlowMap: () => <div data-testid="map" /> }));

let read: (name: string) => unknown = () => undefined;
function Harness({ initial, isEdit = false }: { initial: Record<string, unknown>; isEdit?: boolean }) {
  const [form] = Form.useForm();
  useEffect(() => {
    read = (name) => form.getFieldValue(name);
  }, [form]);
  return (
    <Form form={form} initialValues={initial}>
      <Form.Item label="Distance" name="distanceKm"><InputNumber /></Form.Item>
      <Form.Item label="Cost" name="deliveryCostAmount"><InputNumber /></Form.Item>
      <LoadSummaryPanel form={form} isEdit={isEdit} renderActions={(isReady) => <span data-testid="ready">{String(isReady)}</span>} />
    </Form>
  );
}

const ends = {
  originLocationLatitude: 10.89, originLocationLongitude: 106.75,
  destinationLocationLatitude: 10.0, destinationLocationLongitude: 105.78,
};

describe("LoadSummaryPanel", () => {
  beforeEach(() => {
    route.current = {};
  });

  it("chưa đủ hai điểm thì mời chọn, không vẽ bản đồ", () => {
    render(<Harness initial={{}} />);
    expect(screen.getByText("Chọn điểm lấy và điểm giao để xem tuyến.")).toBeInTheDocument();
    expect(screen.queryByTestId("map")).not.toBeInTheDocument();
    expect(route.asked).toBeNull();
    expect(screen.getByTestId("ready")).toHaveTextContent("false");
  });

  it("có tuyến thì vẽ bản đồ, thời gian chạy, nhưng không tự ghi cự ly vào form", async () => {
    route.current = { distanceMeters: 183_000, durationSeconds: 13_800 };
    render(<Harness initial={ends} />);
    expect(await screen.findByTestId("map")).toBeInTheDocument();
    expect(screen.getByText("3 giờ 50 phút")).toBeInTheDocument();
    expect(read("distanceKm")).toBeUndefined();
  });

  it("hiện cự ly km, cước và số kiện đang có trên form", async () => {
    render(
      <Harness initial={{ distanceKm: 1720.5, deliveryCostAmount: 15_000_000, items: [{ description: "Nước", quantity: 4, unit: "PALLET", kgEach: 800 }] }} />,
    );
    expect(await screen.findByText("1.720,5 km")).toBeInTheDocument();
    expect(screen.getByText(/15\.000\.000/)).toBeInTheDocument();
    expect(screen.getByText("3.200 kg")).toBeInTheDocument();
  });

  it("chưa có cước thì không hiện dòng cước, chỉ nhắc trong điều kiện xếp xe", () => {
    render(<Harness initial={{}} />);
    expect(screen.getByTestId("load-ready-price")).toHaveTextContent("Chưa có cước");
    expect(screen.queryByText("Cước", { selector: ".ant-descriptions-item-label" })).not.toBeInTheDocument();
  });

  it("lấy giờ dự kiến đến làm giờ giao", async () => {
    route.current = { durationSeconds: 3 * 3600 };
    render(<Harness initial={{ ...ends, requestedPickupDate: "2026-12-25T06:00:00.000Z" }} />);
    fireEvent.click(await screen.findByRole("button", { name: "Lấy giờ dự kiến đến làm giờ giao" }));
    await waitFor(() => expect(read("requestedDeliveryDate")).toBe("2026-12-25T09:00:00.000Z"));
  });

  it("khi sửa đơn thì không hiện danh sách điều kiện", () => {
    render(<Harness initial={{ weightKg: 4000 }} isEdit />);
    expect(screen.queryByText("Điều kiện để xếp xe")).not.toBeInTheDocument();
  });
});
