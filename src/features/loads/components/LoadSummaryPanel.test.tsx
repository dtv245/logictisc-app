/** TEST-08: the route estimate fills `distance` only while the user has not set it. */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Form, InputNumber } from "antd";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import { LoadSummaryPanel } from "@/features/loads/components/LoadSummaryPanel";

const routeEstimate = vi.hoisted(() => ({
  current: { estimate: null as null | { distanceMiles: number; durationMinutes: number }, isLoading: false, isError: false },
}));
vi.mock("@/hooks/useRouteEstimate", () => ({ useRouteEstimate: () => routeEstimate.current }));

let read: () => unknown = () => undefined;
function Harness({ initialDistance }: { initialDistance: number }) {
  const [form] = Form.useForm();
  useEffect(() => { read = () => form.getFieldValue("distance"); }, [form]);
  return (
    <Form form={form} initialValues={{ distance: initialDistance }}>
      <Form.Item label="Distance" name="distance"><InputNumber /></Form.Item>
      <LoadSummaryPanel form={form} />
    </Form>
  );
}

const estimate = { distanceMiles: 321, durationMinutes: 300 };

describe("LoadSummaryPanel distance autofill", () => {
  it("fills distance from the estimate while it is untouched and 0", async () => {
    routeEstimate.current = { estimate: null, isLoading: false, isError: false };
    const view = render(<Harness initialDistance={0} />);
    routeEstimate.current = { estimate, isLoading: false, isError: false };
    view.rerender(<Harness initialDistance={0} />);
    await waitFor(() => expect(read()).toBe(321));
  });

  it("does not refill a distance the user edited and cleared", async () => {
    routeEstimate.current = { estimate: null, isLoading: false, isError: false };
    const view = render(<Harness initialDistance={0} />);
    fireEvent.change(screen.getByLabelText("Distance"), { target: { value: "5" } });
    fireEvent.change(screen.getByLabelText("Distance"), { target: { value: "" } });
    routeEstimate.current = { estimate, isLoading: false, isError: false };
    view.rerender(<Harness initialDistance={0} />);
    await waitFor(() => expect(read()).toBeNull());
  });

  it("does not overwrite an existing non-zero distance", async () => {
    routeEstimate.current = { estimate, isLoading: false, isError: false };
    render(<Harness initialDistance={150} />);
    await waitFor(() => expect(read()).toBe(150));
  });
});
