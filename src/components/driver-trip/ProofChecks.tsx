/** Ba điều phải có ở ảnh biên bản: đọc được, có chữ ký, chụp tại điểm giao. */
import { CheckOutlined, ClockCircleOutlined, CloseOutlined, QuestionOutlined } from "@ant-design/icons";
import { Card } from "antd";
import type { ReactNode } from "react";

import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";
import { useProofCheck } from "@/hooks/driver-trip/useProofCheck";
import type { ProofPhoto } from "@/hooks/driver-trip/useProofPhoto";
import type { DriverStop } from "@/types/driver-trip/driverTrip.types";
import { ARRIVAL_RADIUS_METERS, metersBetween } from "@/utils/driver-trip/driverTrip";

type CheckState = "good" | "bad" | "unknown" | "waiting";
const ICONS: Record<CheckState, ReactNode> = {
  bad: <CloseOutlined aria-hidden />,
  good: <CheckOutlined aria-hidden />,
  unknown: <QuestionOutlined aria-hidden />,
  waiting: <ClockCircleOutlined aria-hidden />,
};

interface ProofChecksProps {
  /** Người nhận không ký thì không đòi chữ ký. */
  needsSignature: boolean;
  photo: ProofPhoto;
  stop: DriverStop;
  token: string;
}

export const ProofChecks = ({ needsSignature, photo, stop, token }: ProofChecksProps) => {
  const { distance, text, time } = useDriverTripText();
  const { data, isLoading } = useProofCheck(token, photo);

  const place = () => {
    const values = { place: stop.place, time: time(photo.takenAt) };
    if (!photo.position || !stop.point) return { key: "place", label: text("proof.takenAt", values), state: "unknown" as const };
    const meters = metersBetween(photo.position, stop.point);
    return meters <= ARRIVAL_RADIUS_METERS
      ? { key: "place", label: text("proof.takenHere", values), state: "good" as const }
      : { key: "place", label: text("proof.takenFar", { ...values, distance: distance(meters / 1000) }), state: "bad" as const };
  };
  const read = (key: string, isGood: boolean) => ({
    key, label: text(`proof.${key}.${isGood ? "good" : "bad"}`), state: isGood ? ("good" as const) : ("bad" as const),
  });
  const checks: { key: string; label: string; state: CheckState }[] = [
    ...(data
      ? [read("readable", data.isReadable), ...(needsSignature ? [read("signature", data.hasSignature)] : [])]
      : [{ key: "check", label: text(isLoading ? "proof.checking" : "proof.unchecked"), state: isLoading ? ("waiting" as const) : ("unknown" as const) }]),
    place(),
  ];

  return (
    <Card size="small">
      <ul aria-label={text("proof.checks")} aria-live="polite" className="driver-checks">
        {checks.map(({ key, label, state }) => (
          <li className={`driver-checks__item driver-checks__item--${state}`} key={key}>
            {ICONS[state]}
            {label}
          </li>
        ))}
      </ul>
    </Card>
  );
};
