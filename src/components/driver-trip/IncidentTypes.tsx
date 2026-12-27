/** Sáu loại sự cố, chọn một. */
import { AlertOutlined, ClockCircleOutlined, FrownOutlined, InboxOutlined, StopOutlined, ToolOutlined } from "@ant-design/icons";
import { Radio, type RadioGroupProps } from "antd";
import type { ReactNode } from "react";

import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";
import { DRIVER_INCIDENT_TYPES, type DriverIncidentType } from "@/types/driver-trip/driverTrip.types";

const ICONS: Record<DriverIncidentType, ReactNode> = {
  ACCIDENT: <AlertOutlined aria-hidden />,
  BREAKDOWN: <ToolOutlined aria-hidden />,
  DAMAGE: <InboxOutlined aria-hidden />,
  DELAY: <ClockCircleOutlined aria-hidden />,
  REFUSED: <FrownOutlined aria-hidden />,
  SHORTAGE: <StopOutlined aria-hidden />,
};

export const IncidentTypes = (props: RadioGroupProps) => {
  const { text } = useDriverTripText();
  return (
    <Radio.Group {...props} aria-label={text("incident.type")} className="driver-types">
      {DRIVER_INCIDENT_TYPES.map((type) => (
        <Radio.Button key={type} value={type}>
          {ICONS[type]}
          {text(`incident.types.${type}`)}
        </Radio.Button>
      ))}
    </Radio.Group>
  );
};
