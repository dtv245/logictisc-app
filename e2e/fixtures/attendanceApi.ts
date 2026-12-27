/** Dữ liệu mẫu của màn Chấm công: ca làm mười ngày gần nhất của sáu tài xế, một ca quên chấm giờ ra. */
import { at, failure, paged, uuid, type AppApi, type AppRequest } from "./appApi";
import { driversApi } from "./fleetApi";
import { trips, tripsApi } from "./tripsApi";

const HOUR = 3_600_000;
const VIETNAM_OFFSET = 7;

/** Ngày theo giờ Việt Nam, cách hôm nay `ago` ngày. */
const dayAgo = (ago: number) => at(VIETNAM_OFFSET - ago * 24).slice(0, 10);
const instant = (date: string, hour: number) => new Date(Date.parse(`${date}T00:00:00+07:00`) + hour * HOUR).toISOString();

const minutesBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 60_000);

const shift = (driverId: string, index: number, checkInAt: string, checkOutAt: string | null, extra: object = {}) => {
  const gross = checkOutAt ? minutesBetween(checkInAt, checkOutAt) : 0;
  const breakMinutes = checkOutAt ? 60 : 0;
  const net = Math.max(0, gross - breakMinutes);
  return {
    id: uuid(4000 + index), driverId, workDate: new Date(Date.parse(checkInAt) + VIETNAM_OFFSET * HOUR).toISOString().slice(0, 10),
    status: checkOutAt ? "COMPLETED" : "OPEN", source: "DRIVER_SELF", checkInAt, checkInLatitude: null, checkInLongitude: null,
    checkInLocation: "Bãi Sóng Thần", checkInNote: null, checkOutAt, checkOutLatitude: null, checkOutLongitude: null,
    checkOutLocation: checkOutAt ? "Bãi Sóng Thần" : null, checkOutNote: null, truckId: null as string | null, truckNumber: null as string | null, tripId: null,
    grossMinutes: gross, breakMinutes, netWorkMinutes: net, regularMinutes: Math.min(net, 480), overtimeMinutes: Math.max(0, net - 480),
    standardShiftMinutes: 480, elapsedMinutes: null, isAdjusted: false, version: 1, breaks: [] as object[], adjustments: [] as object[], ...extra,
  };
};
type Shift = ReturnType<typeof shift>;

/** Số giờ làm của từng ngày, bắt đầu từ hôm qua lùi về trước; 0 là không có ca. */
const PEOPLE: readonly [id: string, name: string, hours: readonly number[]][] = [
  [uuid(54), "Đỗ Mạnh Hùng", [7.83, 8, 8, 0, 8.5, 8, 8, 7.5, 8, 8]],
  [uuid(52), "Lê Minh Tuấn", [9.5, 8.17, 9, 8.67, 9, 9.33, 8.5, 0, 8, 9]],
  [uuid(53), "Nguyễn Văn An", [8, 8.5, 9.17, 8, 0, 8.17, 8, 8.5, 8, 8]],
  [uuid(56), "Phạm Văn Dũng", []],
  [uuid(51), "Trần Quốc Bảo", [8.17, 0, 8.83, 8.33, 8, 8.5, 0, 8, 8.17, 8]],
  [uuid(55), "Võ Thành Đạt", [8.75, 9.33, 8, 8, 9, 8.5, 8, 8, 0, 8]],
];
const BAO = PEOPLE[4][0];

const shiftsOf = (): Shift[] => PEOPLE.flatMap(([id, , hours], person) => [
  ...hours.flatMap((worked, index) => {
    const date = dayAgo(index + 1);
    return worked ? [shift(id, person * 20 + index, instant(date, 7.5), instant(date, 8.5 + worked))] : [];
  }),
  // Quốc Bảo vào ca từ hôm kia mà không chấm giờ ra; người khác vừa vào ca.
  ...(id === BAO
    ? [shift(id, person * 20 + 19, instant(dayAgo(2), 7 + 5 / 60), null, { truckId: uuid(1), truckNumber: "51D-117.03" })]
    : hours.length ? [shift(id, person * 20 + 19, at(-1.5 - person / 4), null)] : []),
]);

const sum = (rows: readonly Shift[], key: "breakMinutes" | "grossMinutes" | "netWorkMinutes" | "overtimeMinutes" | "regularMinutes") =>
  rows.reduce((total, row) => total + row[key], 0);

const totals = (rows: readonly Shift[]) => ({
  activeShifts: rows.filter(({ status }) => status === "OPEN").length, completedShifts: rows.filter(({ status }) => status === "COMPLETED").length,
  totalBreakMinutes: sum(rows, "breakMinutes"), totalGrossMinutes: sum(rows, "grossMinutes"), totalNetWorkMinutes: sum(rows, "netWorkMinutes"),
  totalOvertimeMinutes: sum(rows, "overtimeMinutes"), totalRegularMinutes: sum(rows, "regularMinutes"), totalShifts: rows.length,
});

/** Chuyến cuối của Quốc Bảo trong ca quên chấm giờ ra. */
const LAST_TRIP = { ...trips()[3], id: uuid(306), number: 306, truckId: uuid(1), truckNumber: "51D-117.03", completedAt: instant(dayAgo(2), 16 + 40 / 60) };

/** Ghi, hủy ca đổi dữ liệu trong lượt chạy. `refuseCreate` giả lập ghi ca mới bị từ chối. */
export const attendanceApi = ({ empty = false, refuseCreate = 0 } = {}): AppApi => {
  const people = empty ? [] : PEOPLE;
  const shifts = empty ? [] : shiftsOf();
  let refusals = refuseCreate;
  const inRange = (driverId: string, { from, status, to }: Record<string, string>) => shifts.filter((row) =>
    row.driverId === driverId && row.status !== "VOIDED" && row.workDate >= from && row.workDate <= to && (!status || row.status === status));
  const activeOf = (driverId: string) => shifts.find((row) => row.driverId === driverId && row.status === "OPEN") ?? null;

  return {
    ...driversApi(),
    ...tripsApi([...trips(), LAST_TRIP]),
    "GET /api/drivers/attendance/overview": ({ query }: AppRequest) => paged(people.flatMap(([driverId, driverName]) => {
      const rows = inRange(driverId, query);
      const active = activeOf(driverId);
      return query.status && rows.length === 0
        ? []
        : [{ driverId, driverName, ...totals(rows), activeShiftStatus: active?.status ?? null, activeShiftCheckInAt: active?.checkInAt ?? null }];
    })),
    "GET /api/drivers/:id/attendance/timeline": ({ params, query }: AppRequest) => {
      const rows = inRange(params.id, query);
      return {
        activeShift: activeOf(params.id), driverId: params.id, driverName: people.find(([id]) => id === params.id)?.[1] ?? "",
        fromDate: query.from, toDate: query.to, timezone: query.timezone, shifts: rows, summary: totals(rows),
      };
    },
    "POST /api/drivers/:id/attendance/shifts/:shiftId/void": ({ params }: AppRequest) => {
      const row = shifts.find(({ id }) => id === params.shiftId);
      if (!row) return failure(404, "NOT_FOUND");
      if (row.status === "VOIDED") return failure(409, "ATTENDANCE_SHIFT_ALREADY_VOIDED", "The shift is already voided");
      row.status = "VOIDED";
      return row;
    },
    "POST /api/drivers/:id/attendance/shifts": ({ body, params }: AppRequest) => {
      if (refusals > 0) {
        refusals -= 1;
        return failure(409, "ATTENDANCE_SHIFT_OVERLAP", "The attendance time range overlaps with another shift for this driver");
      }
      const row = shift(params.id, 900 + shifts.length, String(body.checkInAt), String(body.checkOutAt), { source: "ADMIN_MANUAL" });
      shifts.push(row);
      return row;
    },
  };
};
