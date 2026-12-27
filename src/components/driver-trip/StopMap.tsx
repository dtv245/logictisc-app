/** Đường từ xe tới điểm dừng; đã đến thì chỉ còn điểm dừng. */
import { DriverMap } from "@/components/driver-trip/DriverMap";
import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";
import type { DriverStop, DriverTrip } from "@/types/driver-trip/driverTrip.types";

interface StopMapProps {
  badge: string;
  stop: DriverStop;
  trip: DriverTrip;
}

export const StopMap = ({ badge, stop, trip }: StopMapProps) => {
  const { text } = useDriverTripText();
  if (!stop.point) return null;
  const truck = stop.times.arrived ? null : trip.position;
  return (
    <DriverMap
      focusKey={`${stop.id}-${truck ? "going" : "there"}`}
      height={170}
      label={text("map.stop", { place: stop.place })}
      route={truck ? trip.route : []}
      stops={[{ badge, label: truck ? "" : stop.place, point: stop.point }]}
      truck={truck ? { label: text("you"), point: truck.point, state: "running" } : undefined}
      view={truck ? [truck.point, stop.point] : [stop.point]}
    />
  );
};
