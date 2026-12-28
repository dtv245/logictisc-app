/** Các bước phải bấm lần lượt ở một điểm, kèm giờ đã bấm. */
import { Card, Steps } from "antd";

import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";
import type { DriverStop } from "@/types/driver-trip/driverTrip.types";
import { nextStep, stopSteps } from "@/utils/driver-trip/driverTrip";

export const StopSteps = ({ stop }: { stop: DriverStop }) => {
  const { stepDone, stepName, text } = useDriverTripText();
  const steps = stopSteps(stop);
  const next = nextStep(stop);
  return (
    <Card size="small" title={text("stepsTitle")}>
      <Steps
        current={next ? steps.indexOf(next) : steps.length}
        direction="vertical"
        items={steps.map((step) => ({ title: stop.times[step] ? stepDone(stop, step, stop.times[step]) : stepName(stop, step) }))}
        size="small"
      />
    </Card>
  );
};
