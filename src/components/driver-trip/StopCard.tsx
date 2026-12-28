/** Thẻ điểm dừng: địa chỉ, giờ dự kiến và giờ hẹn, số hàng, nút chỉ đường và gọi. */
import { CompassOutlined } from "@ant-design/icons";
import { Button, Card, Descriptions } from "antd";

import { CallButton } from "@/components/driver-trip/CallButton";
import { StatusTag } from "@/components/ui/StatusTag";
import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";
import type { DriverStop } from "@/types/driver-trip/driverTrip.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";

const directionsUrl = ([longitude, latitude]: MapboxLngLat) =>
  `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${latitude},${longitude}`;

export const StopCard = ({ stop }: { stop: DriverStop }) => {
  const { cargo, join, text, time, timing } = useDriverTripText();
  const { address, contact, dueAt, etaAt, kind, place, point, times } = stop;
  const status = times.arrived
    ? { label: text("arrivedAt", { time: time(times.arrived) }), tone: "success" as const }
    : timing(stop);
  const schedule = join(etaAt && time(etaAt), dueAt && text("before", { time: time(dueAt) }));

  return (
    <Card extra={status ? <StatusTag label={status.label} tone={status.tone} /> : null} size="small" title={place}>
      <div className="driver-stack">
        {address ? <span className="driver-muted">{address}</span> : null}
        <Descriptions
          column={2}
          items={[
            { children: <strong>{schedule || "—"}</strong>, key: "schedule", label: text("schedule") },
            ...(kind === "rest" ? [] : [{ children: cargo(stop), key: "cargo", label: text(`cargoOf.${kind}`) }]),
          ]}
          layout="vertical"
          size="small"
        />
        {!times.arrived && (point || contact) ? (
          <div className="driver-pair">
            {point ? (
              <Button block href={directionsUrl(point)} icon={<CompassOutlined />} rel="noopener noreferrer" size="large" target="_blank">
                {text("directions")}
              </Button>
            ) : null}
            {contact ? <CallButton block phone={contact.phone}>{text("call", { name: contact.name })}</CallButton> : null}
          </div>
        ) : null}
      </div>
    </Card>
  );
};
