/** Thẻ chuyến: tuyến trên bản đồ, quãng đường, số kiện và tiền tạm ứng. */
import { Card } from "antd";

import { DriverMap } from "@/components/driver-trip/DriverMap";
import { StatusTag } from "@/components/ui/StatusTag";
import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";
import type { DriverStop, DriverTrip } from "@/types/driver-trip/driverTrip.types";
import { currentStop } from "@/utils/driver-trip/driverTrip";

export const TripCard = ({ trip }: { trip: DriverTrip }) => {
  const { distance, money, packages, text, time, weight } = useDriverTripText();
  const state = !currentStop(trip) && trip.stops.length > 0 ? "finished" : trip.acceptedAt ? "accepted" : "new";
  const tone = { accepted: "moving", finished: "success", new: "processing" } as const;

  const first = trip.stops.at(0);
  const marker = (badge: string, key: "pickupAt" | "finishAt", at: string | null | undefined, stop?: DriverStop) =>
    stop?.point ? [{ badge, label: at ? text(key, { time: time(at) }) : "", point: stop.point }] : [];
  const figures = [
    { label: text("stops", { count: trip.stops.length }), value: trip.distanceKm === null ? null : distance(trip.distanceKm) },
    { label: weight(trip.weightKg) ?? text("cargo"), value: packages(trip.packages) },
    { label: text("advance"), value: trip.advance ? money(trip.advance) : null },
  ];

  return (
    <Card
      extra={<StatusTag label={text(`state.${state}`)} tone={tone[state]} />}
      size="small"
      styles={{ body: { padding: 0 } }}
      title={text("route", { from: trip.origin, number: trip.number, to: trip.destination })}
    >
      <DriverMap
        focusKey={trip.number}
        height={150}
        label={text("map.route", { number: trip.number })}
        route={trip.route}
        stops={[...marker("A", "pickupAt", first?.etaAt, first), ...marker("B", "finishAt", trip.finishAt, trip.stops.at(-1))]}
      />
      <dl className="driver-figures">
        {figures.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value ?? "—"}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
};
