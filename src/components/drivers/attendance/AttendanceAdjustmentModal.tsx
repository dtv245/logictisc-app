import { useEffect, useState } from "react";
import { Alert, Button, DatePicker, Form, Input, InputNumber, Modal, Select, Space, Tag, Typography } from "antd";
import type { Dayjs } from "dayjs";
import { useTranslation } from "react-i18next";

import { applyBackendFieldErrors, type FieldErrorFormTarget } from "@/utils/forms/backendFieldErrors";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { StatusTag } from "@/components/StatusTag";
import type {
  ApproveAdjustmentRequest,
  AttendanceAdjustmentType,
  AttendanceAdjustmentView,
  AttendanceShiftView,
  CreateAttendanceAdjustmentRequest,
  RejectAdjustmentRequest,
} from "@/types/drivers/driver-attendance.types";
import {
  ATTENDANCE_TIME_ZONE,
  adjustmentStatusTone,
  formatDateTimeInZone,
  toAttendanceApiInstant,
  toZonedDayjs,
} from "@/utils/drivers/attendance";
import { normalizeHttpError } from "@/utils/httpError";

import styles from "./attendance.module.css";
import { formatDurationMinutes } from "@/utils/duration";

interface SubmitFormValues {
  requestType: AttendanceAdjustmentType;
  requestedCheckInAt?: Dayjs;
  requestedCheckOutAt?: Dayjs;
  requestedBreakMinutes?: number | null;
  reason: string;
}

interface ReviewFormValues {
  reviewNote?: string;
}

export interface AttendanceAdjustmentModalProps {
  open: boolean;
  mode: "submit" | "review";
  shift?: AttendanceShiftView | null;
  adjustment?: AttendanceAdjustmentView | null;
  loading?: boolean;
  timezone?: string;
  onCancel: () => void;
  onSubmit?: (body: CreateAttendanceAdjustmentRequest) => Promise<void>;
  onApprove?: (body: ApproveAdjustmentRequest) => Promise<void>;
  onReject?: (body: RejectAdjustmentRequest) => Promise<void>;
}

export function AttendanceAdjustmentModal({
  open,
  mode,
  shift,
  adjustment,
  loading = false,
  timezone = ATTENDANCE_TIME_ZONE,
  onCancel,
  onSubmit,
  onApprove,
  onReject,
}: AttendanceAdjustmentModalProps) {
  const { t, i18n } = useTranslation();
  const [form] = Form.useForm<SubmitFormValues>();
  const [reviewForm] = Form.useForm<ReviewFormValues>();
  const [submitError, setSubmitError] = useState<unknown>();
  const requestType = Form.useWatch("requestType", form) ?? "EDIT_TIME";

  useEffect(() => {
    if (!open) return;
    if (mode === "submit") {
      form.resetFields();
      form.setFieldsValue({
        requestType: "EDIT_TIME",
        requestedCheckInAt: shift ? toZonedDayjs(shift.checkInAt, timezone) : undefined,
        requestedCheckOutAt: shift ? toZonedDayjs(shift.checkOutAt ?? shift.checkInAt, timezone) : undefined,
        requestedBreakMinutes: shift?.breakMinutes ?? 0,
        reason: "",
      });
    } else {
      reviewForm.resetFields();
    }
  }, [form, mode, open, reviewForm, shift, timezone]);

  const captureError = (error: unknown, targetForm?: typeof form | typeof reviewForm) => {
    setSubmitError(error);
    const normalized = normalizeHttpError(error);
    if (normalized.errors && targetForm) {
      applyBackendFieldErrors(targetForm as unknown as FieldErrorFormTarget, normalized.errors);
    }
  };

  const handleSubmit = async (values: SubmitFormValues) => {
    if (values.requestType === "EDIT_TIME") {
      if (!values.requestedCheckInAt || !values.requestedCheckOutAt) return;
      if (values.requestedCheckOutAt.isBefore(values.requestedCheckInAt)) {
        form.setFields([{
          name: "requestedCheckOutAt",
          errors: [t("driverAttendance.manual.checkOutAfterCheckIn")],
        }]);
        return;
      }
    }
    setSubmitError(undefined);
    const body: CreateAttendanceAdjustmentRequest = {
      ...(shift ? { shiftId: shift.id } : {}),
      requestType: values.requestType,
      reason: values.reason.trim(),
      ...(values.requestType === "EDIT_TIME" && values.requestedCheckInAt && values.requestedCheckOutAt
        ? {
            requestedCheckInAt: toAttendanceApiInstant(values.requestedCheckInAt, timezone),
            requestedCheckOutAt: toAttendanceApiInstant(values.requestedCheckOutAt, timezone),
            requestedBreakMinutes: values.requestedBreakMinutes ?? 0,
          }
        : {}),
    };
    try {
      await onSubmit?.(body);
    } catch (error) {
      captureError(error, form);
    }
  };

  const handleApprove = async () => {
    setSubmitError(undefined);
    try {
      const note = reviewForm.getFieldValue("reviewNote") as string | undefined;
      await onApprove?.({ ...(note?.trim() ? { reviewNote: note.trim() } : {}) });
    } catch (error) {
      captureError(error, reviewForm);
    }
  };

  const handleReject = async () => {
    const note = (reviewForm.getFieldValue("reviewNote") as string | undefined)?.trim();
    if (!note) {
      reviewForm.setFields([{ name: "reviewNote", errors: [t("driverAttendance.review.rejectNoteRequired")] }]);
      return;
    }
    setSubmitError(undefined);
    try {
      await onReject?.({ reviewNote: note });
    } catch (error) {
      captureError(error, reviewForm);
    }
  };

  const errorMessage = submitError ? normalizeHttpError(submitError).message : undefined;

  if (mode === "review") {
    const item = adjustment;
    const formatRange = (checkIn: string | null, checkOut: string | null, breakMinutes: number | null): string => {
      if (!checkIn && !checkOut) return "—";
      const start = checkIn ? formatDateTimeInZone(checkIn, timezone, i18n.language) : "—";
      const end = checkOut ? formatDateTimeInZone(checkOut, timezone, i18n.language) : "—";
      const breakLabel = breakMinutes !== null
        ? ` · ${t("driverAttendance.manual.breakMinutes")}: ${formatDurationMinutes(breakMinutes, i18n.language)}`
        : "";
      return `${start} – ${end}${breakLabel}`;
    };

    return (
      <Modal
        afterClose={() => setSubmitError(undefined)}
        destroyOnHidden
        footer={
          <Space>
            <Button onClick={onCancel}>{t("driverAttendance.actions.close")}</Button>
            {item?.status === "PENDING" ? (
              <>
                <Button danger loading={loading} onClick={() => void handleReject()}>
                  {t("driverAttendance.actions.reject")}
                </Button>
                <Button type="primary" loading={loading} onClick={() => void handleApprove()}>
                  {t("driverAttendance.actions.approve")}
                </Button>
              </>
            ) : null}
          </Space>
        }
        open={open}
        title={t("driverAttendance.review.title")}
        onCancel={onCancel}
      >
        {errorMessage ? (
          <Alert
            showIcon
            style={{ marginBottom: 12 }}
            type="error"
            message={t("driverAttendance.errors.mutationFailed")}
            description={errorMessage}
          />
        ) : null}
        {!item ? (
          <Alert showIcon type="info" message={t("driverAttendance.empty")} />
        ) : (
          <Space direction="vertical" size={12} style={{ width: "100%" }}>
            <Space wrap size={8}>
              <StatusTag
                label={t(`driverAttendance.adjustmentStatus.${item.status}`)}
                tone={adjustmentStatusTone(item.status)}
              />
              <Tag>{t(`driverAttendance.adjustmentType.${item.requestType}`)}</Tag>
              {item.status !== "PENDING" ? (
                <Typography.Text type="secondary">{t("driverAttendance.review.pendingOnly")}</Typography.Text>
              ) : null}
            </Space>
            <div className={styles.detailGrid}>
              <span className={styles.detailLabel}>{t("driverAttendance.review.driver")}</span>
              <span className={styles.detailValue}>{item.driverName || item.driverId}</span>
              <span className={styles.detailLabel}>{t("driverAttendance.review.workDate")}</span>
              <span className={styles.detailValue}>
                {item.shiftWorkDate
                  ? formatDateOnly(item.shiftWorkDate, { locale: i18n.language })
                  : "—"}
              </span>
              <span className={styles.detailLabel}>{t("driverAttendance.review.requestedAt")}</span>
              <span className={styles.detailValue}>
                {formatDateTimeInZone(item.requestedAt, timezone, i18n.language)}
              </span>
              <span className={styles.detailLabel}>{t("driverAttendance.review.previous")}</span>
              <span className={styles.detailValue}>
                {formatRange(item.previousCheckInAt, item.previousCheckOutAt, item.previousBreakMinutes)}
              </span>
              <span className={styles.detailLabel}>{t("driverAttendance.review.requested")}</span>
              <span className={styles.detailValue}>
                {item.requestType === "VOID_SHIFT"
                  ? t("driverAttendance.adjustmentType.VOID_SHIFT")
                  : formatRange(item.requestedCheckInAt, item.requestedCheckOutAt, item.requestedBreakMinutes)}
              </span>
              <span className={styles.detailLabel}>{t("driverAttendance.review.reason")}</span>
              <span className={styles.detailValue}>{item.reason}</span>
              {item.reviewNote ? (
                <>
                  <span className={styles.detailLabel}>{t("driverAttendance.review.reviewNote")}</span>
                  <span className={styles.detailValue}>{item.reviewNote}</span>
                </>
              ) : null}
            </div>
            {item.status === "PENDING" ? (
              <Form<ReviewFormValues> form={reviewForm} layout="vertical">
                <Form.Item name="reviewNote" label={t("driverAttendance.review.reviewNote")}>
                  <Input.TextArea
                    maxLength={2000}
                    placeholder={t("driverAttendance.review.reviewNotePlaceholder")}
                    rows={3}
                  />
                </Form.Item>
              </Form>
            ) : null}
          </Space>
        )}
      </Modal>
    );
  }

  return (
    <Modal
      afterClose={() => setSubmitError(undefined)}
      destroyOnHidden
      confirmLoading={loading}
      okText={t("driverAttendance.actions.submitAdjustment")}
      cancelText={t("driverAttendance.actions.cancel")}
      open={open}
      title={t("driverAttendance.review.submitTitle")}
      onCancel={onCancel}
      onOk={() => form.submit()}
    >
      <Form<SubmitFormValues> form={form} layout="vertical" onFinish={handleSubmit}>
        {errorMessage ? (
          <Alert
            showIcon
            style={{ marginBottom: 12 }}
            type="error"
            message={t("driverAttendance.errors.mutationFailed")}
            description={errorMessage}
          />
        ) : null}
        {shift ? (
          <div className={styles.detailGrid} style={{ marginBottom: 12 }}>
            <span className={styles.detailLabel}>{t("driverAttendance.review.shiftInfo")}</span>
            <span className={styles.detailValue}>
              {formatDateOnly(shift.workDate, { locale: i18n.language })}
              {" · "}
              {formatDateTimeInZone(shift.checkInAt, timezone, i18n.language)}
              {" – "}
              {shift.checkOutAt
                ? formatDateTimeInZone(shift.checkOutAt, timezone, i18n.language)
                : t("driverAttendance.timeline.openNow")}
            </span>
          </div>
        ) : null}
        <Form.Item
          name="requestType"
          label={t("driverAttendance.review.requestType")}
          rules={[{ required: true, message: t("driverAttendance.validation.required", { field: t("driverAttendance.review.requestType") }) }]}
        >
          <Select
            options={[
              { value: "EDIT_TIME", label: t("driverAttendance.adjustmentType.EDIT_TIME") },
              { value: "VOID_SHIFT", label: t("driverAttendance.adjustmentType.VOID_SHIFT") },
            ]}
          />
        </Form.Item>
        {requestType === "EDIT_TIME" ? (
          <>
            <Form.Item
              name="requestedCheckInAt"
              label={t("driverAttendance.review.requestedIn")}
              rules={[{ required: true, message: t("driverAttendance.validation.required", { field: t("driverAttendance.review.requestedIn") }) }]}
            >
              <DatePicker showTime={{ format: "HH:mm" }} format="DD/MM/YYYY HH:mm" style={{ width: "100%" }} />
            </Form.Item>
            <Form.Item
              name="requestedCheckOutAt"
              label={t("driverAttendance.review.requestedOut")}
              rules={[{ required: true, message: t("driverAttendance.validation.required", { field: t("driverAttendance.review.requestedOut") }) }]}
            >
              <DatePicker showTime={{ format: "HH:mm" }} format="DD/MM/YYYY HH:mm" style={{ width: "100%" }} />
            </Form.Item>
            <Form.Item
              name="requestedBreakMinutes"
              label={t("driverAttendance.review.requestedBreak")}
            >
              <InputNumber min={0} max={1440} precision={0} style={{ width: "100%" }} />
            </Form.Item>
          </>
        ) : null}
        <Form.Item
          name="reason"
          label={t("driverAttendance.review.reason")}
          rules={[{
            required: true,
            whitespace: true,
            message: t("driverAttendance.review.reasonRequired"),
          }]}
        >
          <Input.TextArea maxLength={2000} placeholder={t("driverAttendance.review.reasonPlaceholder")} rows={3} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
