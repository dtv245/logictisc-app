import { useCallback, useState } from "react";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { useDriverProfileRequest } from "@/hooks/drivers/useDriverProfileRequest";
import type {
  AttendanceAdjustmentView,
  AttendanceShiftView,
  CheckInRequest,
  CheckOutRequest,
  CreateAttendanceAdjustmentRequest,
  DriverAttendanceTimelineView,
  StartBreakRequest,
} from "@/types/drivers/driver-attendance.types";
import { ATTENDANCE_TIME_ZONE } from "@/utils/drivers/attendance";

export interface MyDriverAttendanceParams {
  from: string;
  to: string;
  timezone?: string;
}

export const useMyDriverAttendance = ({ from, to, timezone = ATTENDANCE_TIME_ZONE }: MyDriverAttendanceParams) => {
  const loadCurrent = useCallback(
    (signal: AbortSignal) => driverAttendanceApi.getCurrent(signal),
    [],
  );
  const loadTimeline = useCallback(
    (signal: AbortSignal) => driverAttendanceApi.getMyTimeline({ from, to, timezone }, signal),
    [from, timezone, to],
  );
  const current = useDriverProfileRequest<AttendanceShiftView | null>(loadCurrent);
  const timeline = useDriverProfileRequest<DriverAttendanceTimelineView>(loadTimeline);
  const { reload: reloadCurrent } = current;
  const { reload: reloadTimeline } = timeline;
  const [mutating, setMutating] = useState(false);
  const [mutationError, setMutationError] = useState<unknown>();

  const reload = useCallback(() => {
    reloadCurrent();
    reloadTimeline();
  }, [reloadCurrent, reloadTimeline]);

  const runMutation = useCallback(
    async <TResult,>(operation: () => Promise<TResult>): Promise<TResult> => {
      setMutating(true);
      setMutationError(undefined);
      try {
        const result = await operation();
        reloadCurrent();
        reloadTimeline();
        return result;
      } catch (error) {
        setMutationError(error);
        throw error;
      } finally {
        setMutating(false);
      }
    },
    [reloadCurrent, reloadTimeline],
  );

  const checkIn = useCallback(
    (body: CheckInRequest) => runMutation<AttendanceShiftView>(() => driverAttendanceApi.checkIn(body)),
    [runMutation],
  );
  const startBreak = useCallback(
    (body: StartBreakRequest) => runMutation<AttendanceShiftView>(() => driverAttendanceApi.startBreak(body)),
    [runMutation],
  );
  const endBreak = useCallback(
    () => runMutation<AttendanceShiftView>(() => driverAttendanceApi.endBreak()),
    [runMutation],
  );
  const checkOut = useCallback(
    (body: CheckOutRequest) => runMutation<AttendanceShiftView>(() => driverAttendanceApi.checkOut(body)),
    [runMutation],
  );
  const submitAdjustment = useCallback(
    (body: CreateAttendanceAdjustmentRequest) =>
      runMutation<AttendanceAdjustmentView>(() => driverAttendanceApi.submitMyAdjustment(body)),
    [runMutation],
  );

  return {
    currentShift: current.data ?? null,
    currentLoading: current.loading,
    currentError: current.error,
    timeline: timeline.data,
    timelineLoading: timeline.loading,
    timelineError: timeline.error,
    reload,
    mutating,
    mutationError,
    clearMutationError: () => setMutationError(undefined),
    checkIn,
    startBreak,
    endBreak,
    checkOut,
    submitAdjustment,
  };
};
