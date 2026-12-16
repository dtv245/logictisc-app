import { useCallback, useState } from "react";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { useDriverProfileRequest } from "@/hooks/drivers/useDriverProfileRequest";
import type {
  ApproveAdjustmentRequest,
  AttendanceAdjustmentStatus,
  AttendanceAdjustmentView,
  AttendanceOverviewQuery,
  AttendanceShiftStatus,
  AttendanceShiftView,
  DriverAttendanceOverviewRowView,
  DriverAttendanceTimelineView,
  ManualShiftRequest,
  RejectAdjustmentRequest,
  UpdateShiftRequest,
  VoidShiftRequest,
} from "@/types/drivers/driver-attendance.types";
import { ATTENDANCE_TIME_ZONE } from "@/utils/drivers/attendance";

const driverRequired = () => Promise.reject(new Error("DRIVER_ID_REQUIRED"));

export const useDriverAttendanceTimeline = (
  driverId: string | undefined,
  from: string,
  to: string,
  timezone: string = ATTENDANCE_TIME_ZONE,
) => {
  const load = useCallback(
    (signal: AbortSignal) =>
      driverId
        ? driverAttendanceApi.getDriverTimeline(driverId, { from, to, timezone }, signal)
        : Promise.reject(new Error("DRIVER_ID_REQUIRED")),
    [driverId, from, to, timezone],
  );
  const request = useDriverProfileRequest<DriverAttendanceTimelineView>(load, Boolean(driverId));
  const { reload } = request;
  const [mutating, setMutating] = useState(false);
  const [mutationError, setMutationError] = useState<unknown>();

  const runMutation = useCallback(
    async <TResult,>(operation: () => Promise<TResult>): Promise<TResult> => {
      setMutating(true);
      setMutationError(undefined);
      try {
        const result = await operation();
        reload();
        return result;
      } catch (error) {
        setMutationError(error);
        throw error;
      } finally {
        setMutating(false);
      }
    },
    [reload],
  );

  const createManualShift = useCallback(
    (body: ManualShiftRequest) =>
      driverId
        ? runMutation<AttendanceShiftView>(() => driverAttendanceApi.createManualShift(driverId, body))
        : driverRequired(),
    [driverId, runMutation],
  );

  const updateShift = useCallback(
    (shiftId: string, body: UpdateShiftRequest) =>
      driverId
        ? runMutation<AttendanceShiftView>(() => driverAttendanceApi.updateShift(driverId, shiftId, body))
        : driverRequired(),
    [driverId, runMutation],
  );

  const voidShift = useCallback(
    (shiftId: string, body: VoidShiftRequest) =>
      driverId
        ? runMutation<AttendanceShiftView>(() => driverAttendanceApi.voidShift(driverId, shiftId, body))
        : driverRequired(),
    [driverId, runMutation],
  );

  const approveAdjustment = useCallback(
    (adjustmentId: string, body: ApproveAdjustmentRequest) =>
      runMutation<AttendanceAdjustmentView>(() => driverAttendanceApi.approveAdjustment(adjustmentId, body)),
    [runMutation],
  );

  const rejectAdjustment = useCallback(
    (adjustmentId: string, body: RejectAdjustmentRequest) =>
      runMutation<AttendanceAdjustmentView>(() => driverAttendanceApi.rejectAdjustment(adjustmentId, body)),
    [runMutation],
  );

  return {
    data: request.data,
    loading: request.loading,
    error: request.error,
    reload,
    mutating,
    mutationError,
    clearMutationError: () => setMutationError(undefined),
    createManualShift,
    updateShift,
    voidShift,
    approveAdjustment,
    rejectAdjustment,
  };
};

export interface DriverAttendanceOverviewParams {
  from: string;
  to: string;
  driverId?: string;
  status?: AttendanceShiftStatus;
  page: number;
  pageSize: number;
  timezone?: string;
}

export const useDriverAttendanceOverview = (params: DriverAttendanceOverviewParams) => {
  const { from, to, driverId, status, page, pageSize, timezone = ATTENDANCE_TIME_ZONE } = params;
  const load = useCallback(
    (signal: AbortSignal) => {
      const query: AttendanceOverviewQuery = {
        from,
        to,
        page,
        pageSize,
        timezone,
        ...(driverId ? { driverId } : {}),
        ...(status ? { status } : {}),
      };
      return driverAttendanceApi.getOverview(query, signal);
    },
    [driverId, from, page, pageSize, status, timezone, to],
  );
  return useDriverProfileRequest<{ items: DriverAttendanceOverviewRowView[]; totalItems: number; totalPages: number; currentPage: number; pageSize: number; hasNext?: boolean }>(load);
};

export interface AttendanceAdjustmentsParams {
  status?: AttendanceAdjustmentStatus;
  driverId?: string;
  page: number;
  pageSize: number;
}

export const useAttendanceAdjustments = (params: AttendanceAdjustmentsParams) => {
  const { status, driverId, page, pageSize } = params;
  const load = useCallback(
    (signal: AbortSignal) =>
      driverAttendanceApi.listAdjustments(
        {
          page,
          pageSize,
          ...(status ? { status } : {}),
          ...(driverId ? { driverId } : {}),
        },
        signal,
      ),
    [driverId, page, pageSize, status],
  );
  const request = useDriverProfileRequest(load);
  const { reload } = request;
  const [mutating, setMutating] = useState(false);
  const [mutationError, setMutationError] = useState<unknown>();

  const runMutation = useCallback(
    async <TResult,>(operation: () => Promise<TResult>): Promise<TResult> => {
      setMutating(true);
      setMutationError(undefined);
      try {
        const result = await operation();
        reload();
        return result;
      } catch (error) {
        setMutationError(error);
        throw error;
      } finally {
        setMutating(false);
      }
    },
    [reload],
  );

  const approveAdjustment = useCallback(
    (adjustmentId: string, body: ApproveAdjustmentRequest) =>
      runMutation<AttendanceAdjustmentView>(() => driverAttendanceApi.approveAdjustment(adjustmentId, body)),
    [runMutation],
  );

  const rejectAdjustment = useCallback(
    (adjustmentId: string, body: RejectAdjustmentRequest) =>
      runMutation<AttendanceAdjustmentView>(() => driverAttendanceApi.rejectAdjustment(adjustmentId, body)),
    [runMutation],
  );

  return {
    data: request.data,
    loading: request.loading,
    error: request.error,
    reload,
    mutating,
    mutationError,
    clearMutationError: () => setMutationError(undefined),
    approveAdjustment,
    rejectAdjustment,
  };
};
