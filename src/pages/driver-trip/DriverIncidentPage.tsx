import { useNavigate } from "react-router-dom";

import { IncidentForm } from "@/components/driver-trip/IncidentForm";
import { IncidentSent } from "@/components/driver-trip/IncidentSent";
import { driverTripPaths } from "@/constants/driverTripPaths";
import { useDriverTripView } from "@/hooks/driver-trip/useDriverTrip";
import { currentStop } from "@/utils/driver-trip/driverTrip";

/** Báo sự cố, hoặc theo dõi sự cố đang mở. Mỗi chuyến chỉ có một sự cố mở một lúc. */
export const DriverIncidentPage = () => {
  const { outbox, record, token, trip } = useDriverTripView();
  const navigate = useNavigate();
  const paths = driverTripPaths(token);
  const stop = currentStop(trip);
  // Chưa nhận chuyến thì chưa có điểm dừng nào để quay về.
  const back = trip.acceptedAt && stop ? paths.stop(stop.id) : paths.home;

  if (!trip.incident) return <IncidentForm back={back} outbox={outbox} record={record} trip={trip} />;
  return (
    <IncidentSent
      back={paths.home}
      incident={trip.incident}
      onResume={() => {
        record({ at: new Date().toISOString(), type: "resume" });
        navigate(back, { replace: true });
      }}
      outbox={outbox}
      trip={trip}
    />
  );
};
