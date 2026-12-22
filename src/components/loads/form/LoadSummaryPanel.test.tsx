/** The summary panel is read-only: distance/cost are filled by the pricing panel from the server quote. */
import { render, screen, waitFor } from "@testing-library/react";
import { Form, InputNumber } from "antd";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import { LoadSummaryPanel } from "@/components/loads/form/LoadSummaryPanel";

const routeEstimate = vi.hoisted(() => ({
  current: { estimate: null as null | { distanceMiles: number; durationMinutes: number }, isLoading: false, isError: false },
}));
vi.mock("@/hooks/useRouteEstimate", () => ({ useRouteEstimate: () => routeEstimate.current }));

let read: (name: string) => unknown = () => undefined;
function Harness({ initial }: { initial: Record<string, unknown> }) {
  const [form] = Form.useForm();
  useEffect(() => { read = (name) => form.getFieldValue(name); }, [form]);
  return (
    <Form form={form} initialValues={initial}>
      <Form.Item label="Distance" name="distanceKm"><InputNumber /></Form.Item>
      <Form.Item label="Cost" name="deliveryCostAmount"><InputNumber /></Form.Item>
      <Form.Item label="Weight" name="weightKg"><InputNumber /></Form.Item>
      <LoadSummaryPanel form={form} />
    </Form>
  );
}

const estimate = { distanceMiles: 100, durationMinutes: 300 };

describe("LoadSummaryPanel", () => {
  it("never writes distance fields when a route estimate arrives", async () => {
    routeEstimate.current = { estimate: null, isLoading: false, isError: false };
    const view = render(<Harness initial={{}} />);
    routeEstimate.current = { estimate, isLoading: false, isError: false };
    view.rerender(<Harness initial={{}} />);
    await waitFor(() => expect(screen.getByText(/160,9 km/)).toBeInTheDocument());
    expect(read("distanceKm")).toBeUndefined();
    expect(read("distance")).toBeUndefined();
  });

  it("shows the form's km distance, VND cost and kg weight", () => {
    routeEstimate.current = { estimate, isLoading: false, isError: false };
    render(<Harness initial={{ distanceKm: 1720.5, deliveryCostAmount: 15000000, weightKg: 12500 }} />);
    expect(screen.getByText(/1.720,5 km/)).toBeInTheDocument();
    expect(screen.getByText(/15\.000\.000/)).toBeInTheDocument();
    expect(screen.getByText("12.500 kg")).toBeInTheDocument();
  });

  it("shows a dash for cost when no price is set", () => {
    routeEstimate.current = { estimate: null, isLoading: false, isError: false };
    render(<Harness initial={{}} />);
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });
});
