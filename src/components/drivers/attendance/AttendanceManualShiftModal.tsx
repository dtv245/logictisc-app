import { useEffect, useState } from "react";
import { Alert, DatePicker, Form, Input, InputNumber, Modal } from "antd";
import type { Dayjs } from "dayjs";
import { useTranslation } from "react-i18next";

import { applyBackendFieldErrors, type FieldErrorFormTarget } from "@/utils/forms/backendFieldErrors";
import type { AttendanceShiftView } from "@/types/drivers/driver-attendance.types";
import {
  ATTENDANCE_TIME_ZONE,
  toAttendanceApiInstant,
  toZonedDayjs,
} from "@/utils/drivers/attendance";
import { normalizeHttpError } from "@/utils/httpError";

import styles from "./attendance.module.css";

export interface AttendanceManualShiftPayload {
  checkInAt: string;
  checkOutAt: string;
  breakMinutes: number;
  truckId?: string;
  tripId?: string;
  checkInLocation?: string;
  checkOutLocation?: string;
  note?: string;
  timezone: string;
  reason: string;
  expectedVersion?: number;
}

interface ManualShiftFormValues {
  checkInAt: Dayjs;
  checkOutAt: Dayjs;
  breakMinutes?: number | null;
  truckId?: string;
  tripId?: string;
  checkInLocation?: string;
  checkOutLocation?: string;
  note?: string;
  reason: string;
  period?: [Dayjs, Dayjs];
}

export interface AttendanceManualShiftModalProps {
  open: boolean;
  mode: "create" | "edit";
  shift?: AttendanceShiftView | null;
  loading?: boolean;
  timezone?: string;
  onCancel: () => void;
  onSubmit: (payload: AttendanceManualShiftPayload) => Promise<void>;
}

const blankToUndefined = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

export function AttendanceManualShiftModal({
  open,
  mode,
  shift,
  loading = false,
  timezone = ATTENDANCE_TIME_ZONE,
  onCancel,
  onSubmit,
}: AttendanceManualShiftModalProps) {
  const { t } = useTranslation();
  const [form] = Form.useForm<ManualShiftFormValues>();
  const [submitError, setSubmitError] = useState<unknown>();

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    const nowInZone = toZonedDayjs(new Date().toISOString(), timezone);
    const initial: Partial<ManualShiftFormValues> = shift
      ? {
          checkInAt: toZonedDayjs(shift.checkInAt, timezone),
          checkOutAt: toZonedDayjs(shift.checkOutAt ?? new Date().toISOString(), timezone),
          breakMinutes: shift.breakMinutes,
          truckId: shift.truckId ?? "",
          tripId: shift.tripId ?? "",
          checkInLocation: shift.checkInLocation ?? "",
          checkOutLocation: shift.checkOutLocation ?? "",
          note: shift.checkOutNote ?? shift.checkInNote ?? "",
          reason: "",
        }
      : {
          checkInAt: nowInZone,
          checkOutAt: nowInZone?.add(1, "hour"),
          breakMinutes: 0,
          truckId: "",
          tripId: "",
          checkInLocation: "",
          checkOutLocation: "",
          note: "",
          reason: "",
        };
    form.setFieldsValue(initial as ManualShiftFormValues);
  }, [form, open, shift, timezone]);

  const handleFinish = async (values: ManualShiftFormValues) => {
    if (!values.checkInAt || !values.checkOutAt) return;
    if (values.checkOutAt.isBefore(values.checkInAt)) {
      form.setFields([{ name: "checkOutAt", errors: [t("driverAttendance.manual.checkOutAfterCheckIn")] }]);
      return;
    }
    setSubmitError(undefined);
    const payload: AttendanceManualShiftPayload = {
      checkInAt: toAttendanceApiInstant(values.checkInAt, timezone),
      checkOutAt: toAttendanceApiInstant(values.checkOutAt, timezone),
      breakMinutes: values.breakMinutes ?? 0,
      timezone,
      reason: values.reason.trim(),
      ...(blankToUndefined(values.truckId) ? { truckId: values.truckId?.trim() } : {}),
      ...(blankToUndefined(values.tripId) ? { tripId: values.tripId?.trim() } : {}),
      ...(blankToUndefined(values.checkInLocation) ? { checkInLocation: values.checkInLocation?.trim() } : {}),
      ...(blankToUndefined(values.checkOutLocation) ? { checkOutLocation: values.checkOutLocation?.trim() } : {}),
      ...(blankToUndefined(values.note) ? { note: values.note?.trim() } : {}),
      ...(mode === "edit" && shift ? { expectedVersion: shift.version } : {}),
    };
    try {
      await onSubmit(payload);
    } catch (error) {
      setSubmitError(error);
      const normalized = normalizeHttpError(error);
      if (normalized.errors) {
        applyBackendFieldErrors(form as unknown as FieldErrorFormTarget, normalized.errors);
      }
    }
  };

  const errorMessage = submitError ? normalizeHttpError(submitError).message : undefined;

  return (
    <Modal
      afterClose={() => setSubmitError(undefined)}
      destroyOnHidden
      confirmLoading={loading}
      okText={t("driverAttendance.actions.save")}
      cancelText={t("driverAttendance.actions.cancel")}
      open={open}
      title={mode === "create" ? t("driverAttendance.manual.createTitle") : t("driverAttendance.manual.editTitle")}
      onCancel={onCancel}
      onOk={() => form.submit()}
    >
      <Form<ManualShiftFormValues> form={form} layout="vertical" onFinish={handleFinish}>
        {errorMessage ? (
          <Alert
            showIcon
            style={{ marginBottom: 12 }}
            type="error"
            message={t("driverAttendance.errors.mutationFailed")}
            description={errorMessage}
          />
        ) : null}
        <Alert
          showIcon
          style={{ marginBottom: 12 }}
          type="info"
          message={t("driverAttendance.manual.timezoneNote", { timezone })}
        />
        <Form.Item
          name="checkInAt"
          label={t("driverAttendance.manual.checkInAt")}
          rules={[{ required: true, message: t("driverAttendance.validation.required", { field: t("driverAttendance.manual.checkInAt") }) }]}
        >
          <DatePicker showTime={{ format: "HH:mm" }} format="DD/MM/YYYY HH:mm" style={{ width: "100%" }} />
        </Form.Item>
        <Form.Item
          name="checkOutAt"
          label={t("driverAttendance.manual.checkOutAt")}
          rules={[{ required: true, message: t("driverAttendance.validation.required", { field: t("driverAttendance.manual.checkOutAt") }) }]}
        >
          <DatePicker showTime={{ format: "HH:mm" }} format="DD/MM/YYYY HH:mm" style={{ width: "100%" }} />
        </Form.Item>
        <Form.Item
          name="breakMinutes"
          label={t("driverAttendance.manual.breakMinutes")}
        >
          <InputNumber min={0} max={1440} precision={0} style={{ width: "100%" }} />
        </Form.Item>
        <div className={styles.formGrid}>
          <Form.Item name="truckId" label={t("driverAttendance.manual.truckId")}>
            <Input allowClear />
          </Form.Item>
          <Form.Item name="tripId" label={t("driverAttendance.manual.tripId")}>
            <Input allowClear />
          </Form.Item>
          <Form.Item name="checkInLocation" label={t("driverAttendance.manual.checkInLocation")}>
            <Input allowClear maxLength={255} />
          </Form.Item>
          <Form.Item name="checkOutLocation" label={t("driverAttendance.manual.checkOutLocation")}>
            <Input allowClear maxLength={255} />
          </Form.Item>
        </div>
        <Form.Item name="note" label={t("driverAttendance.manual.note")}>
          <Input.TextArea maxLength={500} rows={2} />
        </Form.Item>
        <Form.Item
          name="reason"
          label={t("driverAttendance.manual.reason")}
          rules={[{
            required: true,
            whitespace: true,
            message: t("driverAttendance.manual.reasonRequired"),
          }]}
        >
          <Input.TextArea maxLength={2000} placeholder={t("driverAttendance.manual.reasonPlaceholder")} rows={2} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
