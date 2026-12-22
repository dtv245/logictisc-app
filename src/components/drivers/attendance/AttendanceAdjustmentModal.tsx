import { useEffect, useState } from "react";
import { Alert, Button, Form, Input, Modal, Space, Tag, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { applyBackendFieldErrors, type FieldErrorFormTarget } from "@/utils/forms/backendFieldErrors";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { StatusTag } from "@/components/ui/StatusTag";
import type {
  ApproveAdjustmentRequest,
  AttendanceAdjustmentView,
  RejectAdjustmentRequest,
} from "@/types/drivers/driver-attendance.types";
import {
  ATTENDANCE_TIME_ZONE,
  adjustmentStatusTone,
  formatDateTimeInZone,
} from "@/utils/drivers/attendance";
import { normalizeHttpError } from "@/lib/httpError";

import styles from "./attendance.module.css";
import { formatDurationMinutes } from "@/utils/duration";

interface ReviewFormValues {
  reviewNote?: string;
}

export interface AttendanceAdjustmentModalProps {
  open: boolean;
  adjustment?: AttendanceAdjustmentView | null;
  loading?: boolean;
  timezone?: string;
  onCancel: () => void;
  onApprove?: (body: ApproveAdjustmentRequest) => Promise<void>;
  onReject?: (body: RejectAdjustmentRequest) => Promise<void>;
}

export function AttendanceAdjustmentModal({
  open,
  adjustment,
  loading = false,
  timezone = ATTENDANCE_TIME_ZONE,
  onCancel,
  onApprove,
  onReject,
}: AttendanceAdjustmentModalProps) {
  const { t, i18n } = useTranslation();
  const [reviewForm] = Form.useForm<ReviewFormValues>();
  const [submitError, setSubmitError] = useState<unknown>();

  useEffect(() => {
    if (open) reviewForm.resetFields();
  }, [open, reviewForm]);

  const captureError = (error: unknown) => {
    setSubmitError(error);
    const normalized = normalizeHttpError(error);
    if (normalized.errors) {
      applyBackendFieldErrors(reviewForm as unknown as FieldErrorFormTarget, normalized.errors);
    }
  };

  const handleApprove = async () => {
    setSubmitError(undefined);
    try {
      const note = reviewForm.getFieldValue("reviewNote") as string | undefined;
      await onApprove?.({ ...(note?.trim() ? { reviewNote: note.trim() } : {}) });
    } catch (error) {
      captureError(error);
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
      captureError(error);
    }
  };

  const errorMessage = submitError ? normalizeHttpError(submitError).message : undefined;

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
