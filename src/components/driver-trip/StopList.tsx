/** Các điểm dừng theo giờ; điểm văn phòng vừa đổi được tô màu. */
import { Card, Empty } from "antd";

import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";
import type { DriverStop } from "@/types/driver-trip/driverTrip.types";

export const StopList = ({ stops }: { stops: readonly DriverStop[] }) => {
  const { stopNote, stopTitle, text, time } = useDriverTripText();
  if (stops.length === 0) {
    return (
      <Card size="small">
        <Empty description={text("noStops")} image={Empty.PRESENTED_IMAGE_SIMPLE} />
      </Card>
    );
  }
  return (
    <Card size="small" styles={{ body: { padding: 0 } }}>
      <ol aria-label={text("stopList")} className="driver-stops">
        {stops.map((stop) => {
          const { departed } = stop.times;
          const at = departed ?? stop.etaAt ?? stop.dueAt;
          const mark = departed ? "driver-stops__stop--done" : stop.isChanged ? "driver-stops__stop--changed" : undefined;
          return (
            <li className={mark} key={stop.id}>
              <span className="driver-stops__time">{at ? time(at) : "—"}</span>
              <TwoLineCell main={stopTitle(stop)} sub={stopNote(stop)} />
              {departed ? <StatusTag label={text("stopDone")} tone="success" /> : null}
              {!departed && stop.isChanged ? <StatusTag label={text("stopChanged")} tone="warning" /> : null}
            </li>
          );
        })}
      </ol>
    </Card>
  );
};
