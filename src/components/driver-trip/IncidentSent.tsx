/** Sự cố đã báo: văn phòng đã nhận chưa, ai đang xử lý và bước tiếp theo. */
import { Alert, Button, Card, Result, Timeline } from "antd";

import { CallButton } from "@/components/driver-trip/CallButton";
import { DriverScreen } from "@/components/driver-trip/DriverScreen";
import { OutboxNotice } from "@/components/driver-trip/OutboxNotice";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import type { DriverTripView } from "@/hooks/driver-trip/useDriverTrip";
import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";
import type { DriverIncident, DriverTrip } from "@/types/driver-trip/driverTrip.types";

const COLORS = { doing: "blue", done: "green", todo: "gray" } as const;

interface IncidentSentProps {
  back: string;
  incident: DriverIncident;
  onResume: () => void;
  outbox: DriverTripView["outbox"];
  trip: DriverTrip;
}

export const IncidentSent = ({ back, incident, onResume, outbox, trip }: IncidentSentProps) => {
  const { join, text, time } = useDriverTripText();
  const { description, progress, sentAt, type } = incident;
  const { dispatcher, position } = trip;
  const isRoadside = type === "BREAKDOWN" || type === "ACCIDENT";
  const summary = join(text(`incident.types.${type}`), position?.label && text("incident.at", { place: position.label }));

  return (
    <DriverScreen
      back={back}
      foot={
        <>
          {dispatcher ? (
            <CallButton block phone={dispatcher.phone} type="primary">{text("incident.callDispatcher", { name: dispatcher.name })}</CallButton>
          ) : null}
          <Button block onClick={onResume} size="large">{text(type === "BREAKDOWN" ? "incident.repaired" : "incident.resume")}</Button>
        </>
      }
      sub={join(trip.number, text("incident.sentAt", { time: time(sentAt) }))}
      title={text("incident.sentTitle")}
    >
      <OutboxNotice {...outbox} />
      <Card size="small">
        <Result
          className="driver-result"
          status={progress ? "success" : "info"}
          subTitle={progress ? <TwoLineCell main={summary} sub={description} /> : text("incident.sendingHint")}
          title={text(progress ? "incident.received" : "incident.sending")}
        />
      </Card>
      {progress && progress.length > 0 ? (
        <Card size="small" title={text("incident.progress")}>
          <Timeline
            className="driver-timeline"
            items={progress.map(({ at, detail, state, title }) => ({
              children: <TwoLineCell main={at ? `${time(at)} ${title}` : title} sub={detail} />,
              color: COLORS[state],
              key: `${at ?? ""}${title}`,
            }))}
          />
        </Card>
      ) : null}
      {isRoadside ? <Alert message={text("incident.safety")} type="warning" /> : null}
    </DriverScreen>
  );
};
