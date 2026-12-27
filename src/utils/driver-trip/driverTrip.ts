/** Quy tắc của chuyến trên điện thoại tài xế: thứ tự các bước, điểm đang tới, và chuyến sau mỗi lần bấm. */
import type { DriverAction, DriverStep, DriverStop, DriverStopKind, DriverTrip } from "@/types/driver-trip/driverTrip.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";

/** Xa điểm dừng hơn mức này thì hỏi lại trước khi ghi giờ đến. */
export const ARRIVAL_RADIUS_METERS = 500;
const EARTH_RADIUS_METERS = 6_371_000;

const STEPS: Readonly<Record<DriverStopKind, readonly DriverStep[]>> = {
  delivery: ["arrived", "started", "counted", "signed", "departed"],
  pickup: ["arrived", "started", "counted", "departed"],
  rest: ["arrived", "departed"],
};

export const stopSteps = ({ kind }: Pick<DriverStop, "kind">): readonly DriverStep[] => STEPS[kind];

/** Bước kế tiếp phải bấm; đã rời điểm thì không còn bước nào. */
export const nextStep = (stop: DriverStop): DriverStep | undefined =>
  stop.times.departed ? undefined : stopSteps(stop).find((step) => !stop.times[step]);

/** Điểm đang tới hoặc đang làm. */
export const currentStop = ({ stops }: DriverTrip): DriverStop | undefined => stops.find(({ times }) => !times.departed);

export const metersBetween = ([fromLng, fromLat]: MapboxLngLat, [toLng, toLat]: MapboxLngLat): number => {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const chord =
    Math.sin(radians(toLat - fromLat) / 2) ** 2 +
    Math.cos(radians(fromLat)) * Math.cos(radians(toLat)) * Math.sin(radians(toLng - fromLng) / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(chord));
};

const editStop = (trip: DriverTrip, stopId: string, edit: (stop: DriverStop) => Partial<DriverStop>): DriverTrip => ({
  ...trip,
  stops: trip.stops.map((stop) => (stop.id === stopId ? { ...stop, ...edit(stop) } : stop)),
});

/** Chuyến sau khi tài xế bấm; bấm lại việc đã ghi thì giữ nguyên giờ cũ. */
export const applyDriverAction = (trip: DriverTrip, action: DriverAction): DriverTrip => {
  switch (action.type) {
    case "accept":
      return { ...trip, acceptedAt: trip.acceptedAt ?? action.at };
    case "step":
      return editStop(trip, action.stopId, ({ times }) => ({ times: { [action.step]: action.at, ...times } }));
    case "proof":
      // Không ký thì chưa rời điểm: còn phải gọi văn phòng quyết định chờ hay chở về.
      return editStop(trip, action.stopId, ({ times }) => ({
        refusalReason: action.refusalReason,
        times: { signed: action.at, ...(action.refusalReason ? {} : { departed: action.at }), ...times },
      }));
    case "incident":
      return {
        ...trip,
        incident: trip.incident ?? {
          description: action.description, progress: null, sentAt: action.at, type: action.incidentType,
        },
      };
    case "resume":
      return { ...trip, incident: null };
  }
};
