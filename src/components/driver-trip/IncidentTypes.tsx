/** Sáu loại sự cố, chọn một. */
import { Radio, type RadioGroupProps } from "antd";
import { Ban, Clock, Frown, PackageX, Siren, Wrench } from "lucide-react";
import type { ReactNode } from "react";

import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";
import { DRIVER_INCIDENT_TYPES, type DriverIncidentType } from "@/types/driver-trip/driverTrip.types";

const ICONS: Record<DriverIncidentType, ReactNode> = {
  ACCIDENT: <Siren aria-hidden />,
  BREAKDOWN: <Wrench aria-hidden />,
  DAMAGE: <PackageX aria-hidden />,
  DELAY: <Clock aria-hidden />,
  REFUSED: <Frown aria-hidden />,
  SHORTAGE: <Ban aria-hidden />,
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
