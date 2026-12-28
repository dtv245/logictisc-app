/** Điểm dừng đang làm: một nút lớn cho bước kế tiếp, mỗi lần bấm ghi một mốc giờ. */
import { WarningOutlined } from "@ant-design/icons";
import { Alert, App, Button } from "antd";
import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import { CallButton } from "@/components/driver-trip/CallButton";
import { CameraButton } from "@/components/driver-trip/CameraButton";
import { DriverScreen } from "@/components/driver-trip/DriverScreen";
import { OutboxNotice } from "@/components/driver-trip/OutboxNotice";
import { StopCard } from "@/components/driver-trip/StopCard";
import { StopMap } from "@/components/driver-trip/StopMap";
import { StopSteps } from "@/components/driver-trip/StopSteps";
import { LinkButton } from "@/components/ui/LinkButton";
import { driverTripPaths } from "@/constants/driverTripPaths";
import { useDriverTripView } from "@/hooks/driver-trip/useDriverTrip";
import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";
import { readDevicePosition } from "@/lib/devicePosition";
import type { DriverStep, DriverStop } from "@/types/driver-trip/driverTrip.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import { ARRIVAL_RADIUS_METERS, currentStop, metersBetween, nextStep } from "@/utils/driver-trip/driverTrip";

export const DriverStopPage = () => {
  const { stopId } = useParams();
  const { outbox, record, takePhoto, token, trip } = useDriverTripView();
  const { distance, join, stepAction, text } = useDriverTripText();
  const { modal } = App.useApp();
  const navigate = useNavigate();
  const [isLocating, setIsLocating] = useState(false);
  const paths = driverTripPaths(token);
  const stop = currentStop(trip);

  // Chỉ làm việc với điểm hiện tại; xong điểm này thì tự quay về chuyến để đi điểm kế.
  if (!stop || stop.id !== stopId || !trip.acceptedAt) return <Navigate replace to={paths.home} />;
  const step = nextStep(stop);
  const badge = String(trip.stops.indexOf(stop) + 1);

  const save = (target: DriverStop, done: Exclude<DriverStep, "signed">, at: string, position: MapboxLngLat | null = null) =>
    record({ at, position, step: done, stopId: target.id, type: "step" });

  const arrive = async () => {
    // Giờ đến là lúc bấm, không phải lúc bắt xong định vị.
    const at = new Date().toISOString();
    setIsLocating(true);
    const position = await readDevicePosition();
    setIsLocating(false);
    const meters = position && stop.point ? metersBetween(position, stop.point) : 0;
    if (meters <= ARRIVAL_RADIUS_METERS) {
      save(stop, "arrived", at, position);
      return;
    }
    modal.confirm({
      cancelText: text("far.cancel"),
      content: text("far.hint"),
      okText: text("far.confirm"),
      onOk: () => save(stop, "arrived", at, position),
      title: text("far.title", { distance: distance(meters / 1000), place: stop.place }),
    });
  };

  const foot = () => {
    if (step === "signed") {
      return (
        <CameraButton
          block
          onTake={(photo) => {
            takePhoto(stop.id, photo);
            navigate(paths.proof(stop.id));
          }}
          type="primary"
        >
          {stepAction(stop, step)}
        </CameraButton>
      );
    }
    if (!step) return undefined;
    return (
      <Button
        block
        loading={isLocating}
        onClick={() => (step === "arrived" ? void arrive() : save(stop, step, new Date().toISOString()))}
        size="large"
        type="primary"
      >
        {stepAction(stop, step)}
      </Button>
    );
  };

  return (
    <DriverScreen
      back={paths.home}
      extra={<LinkButton danger icon={<WarningOutlined />} size="large" to={paths.incident}>{text("incident.button")}</LinkButton>}
      foot={foot()}
      sub={join(trip.number, stop.loadNumber && text("load", { number: stop.loadNumber }))}
      title={text(`stopNumber.${stop.kind}`, { number: badge, total: trip.stops.length })}
    >
      <OutboxNotice {...outbox} />
      {stop.refusalReason ? (
        <>
          <Alert description={stop.refusalReason} message={text("refused")} type="error" />
          {trip.dispatcher ? (
            <CallButton block danger phone={trip.dispatcher.phone}>{text("call", { name: trip.dispatcher.name })}</CallButton>
          ) : null}
        </>
      ) : null}
      <StopMap badge={badge} stop={stop} trip={trip} />
      <StopCard stop={stop} />
      {stop.note && !stop.times.arrived ? <Alert message={stop.note} type="warning" /> : null}
      <StopSteps stop={stop} />
    </DriverScreen>
  );
};
