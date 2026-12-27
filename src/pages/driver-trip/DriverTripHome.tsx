/** Chuyến hôm nay của tài xế: đi đâu, mấy giờ, và một nút cho việc kế tiếp. */
import { CompassOutlined, FileTextOutlined } from "@ant-design/icons";
import { Alert, Button, Card } from "antd";

import { CallButton } from "@/components/driver-trip/CallButton";
import { DriverScreen } from "@/components/driver-trip/DriverScreen";
import { OutboxNotice } from "@/components/driver-trip/OutboxNotice";
import { StopList } from "@/components/driver-trip/StopList";
import { TripCard } from "@/components/driver-trip/TripCard";
import { LinkButton } from "@/components/ui/LinkButton";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { driverTripPaths } from "@/constants/driverTripPaths";
import { useDriverTripView } from "@/hooks/driver-trip/useDriverTrip";
import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";
import { currentStop } from "@/utils/driver-trip/driverTrip";

export const DriverTripHome = () => {
  const { loadedAt, outbox, record, token, trip } = useDriverTripView();
  const { distance, join, shortDay, text, time } = useDriverTripText();
  const paths = driverTripPaths(token);
  const { acceptBefore, acceptedAt, dispatcher, incident, stops, toNextStopKm, waybillUrl } = trip;
  const stop = currentStop(trip);
  const isLate = !acceptedAt && acceptBefore !== null && Date.parse(acceptBefore) < loadedAt;

  const goLabel = () => {
    if (!stop) return "";
    const number = stops.indexOf(stop) + 1;
    if (stop.times.arrived) return text("continueStop", { number });
    return join(text("goToStop", { number }), toNextStopKm === null ? null : text("remaining", { distance: distance(toNextStopKm) }));
  };
  const accept = (
    <div className="driver-screen__foot-row">
      <LinkButton size="large" to={paths.incident}>{text("problem")}</LinkButton>
      <Button onClick={() => record({ at: new Date().toISOString(), type: "accept" })} size="large" type="primary">
        {text("accept")}
      </Button>
    </div>
  );
  const go = stop ? (
    <LinkButton block icon={<CompassOutlined />} size="large" to={paths.stop(stop.id)} type="primary">{goLabel()}</LinkButton>
  ) : undefined;

  return (
    <DriverScreen
      extra={dispatcher ? <CallButton phone={dispatcher.phone}>{text("call", { name: dispatcher.name })}</CallButton> : undefined}
      foot={stops.length > 0 && !acceptedAt ? accept : go}
      sub={join(shortDay(Date.parse(trip.startsAt)), text("truck", { plate: trip.truckPlate }))}
      title={text("hello", { name: trip.driverName })}
    >
      <OutboxNotice {...outbox} />
      {isLate ? <Alert message={text("acceptLate", { time: time(acceptBefore) })} showIcon type="warning" /> : null}
      {incident ? (
        <Alert
          action={<LinkButton to={paths.incident}>{text("incident.view")}</LinkButton>}
          message={text("incident.open")}
          showIcon
          type="error"
        />
      ) : null}
      {!stop && stops.length > 0 ? <Alert description={text("finished.hint")} message={text("finished.title")} showIcon type="success" /> : null}
      <TripCard trip={trip} />
      <StopList stops={stops} />
      <Card size="small">
        <div className="driver-row">
          <TwoLineCell main={text("waybill.title")} sub={text(waybillUrl ? "waybill.hint" : "waybill.none")} />
          <Button disabled={!waybillUrl} href={waybillUrl ?? undefined} icon={<FileTextOutlined />} rel="noopener noreferrer" target="_blank">
            {text("waybill.open")}
          </Button>
        </div>
      </Card>
    </DriverScreen>
  );
};
