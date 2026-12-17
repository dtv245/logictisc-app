import { useState } from "react";
import { Alert, Button, Form, Input, Modal, Space, Spin, Tag, message } from "antd";
import { PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { QueryErrorState } from "@/components/ErrorStates";
import type {
  AttendanceAdjustmentView,
  AttendanceRangePreset,
  AttendanceShiftView,
  ManualShiftRequest,
  UpdateShiftRequest,
} from "@/types/drivers/driver-attendance.types";
import { useDriverAttendanceTimeline } from "@/hooks/drivers/useDriverAttendance";
import { ApiHttpError, normalizeHttpError } from "@/utils/httpError";
import { ATTENDANCE_TIME_ZONE, resolvePresetRange } from "@/utils/drivers/attendance";

import { AttendanceAdjustmentModal } from "@/components/drivers/attendance/AttendanceAdjustmentModal";
import { AttendanceManualShiftModal, type AttendanceManualShiftPayload } from "@/components/drivers/attendance/AttendanceManualShiftModal";
import { AttendanceRangePicker } from "@/components/drivers/attendance/AttendanceRangePicker";
import { DriverAttendanceSummaryCards } from "@/components/drivers/attendance/DriverAttendanceSummaryCards";
import { DriverAttendanceTimeline } from "@/components/drivers/attendance/DriverAttendanceTimeline";
import styles from "./attendance.module.css";

export interface DriverAttendanceTabProps {
  driverId: string;
  canManage: boolean;
  timezone?: string;
}

interface VoidFormValues {
  reason: string;
}

export function DriverAttendanceTab({
  driverId,
  canManage,
  timezone = ATTENDANCE_TIME_ZONE,
}: DriverAttendanceTabProps) {
  const { t } = useTranslation();
  const [messageApi, messageContext] = message.useMessage();
  const [range, setRange] = useState<{
    preset: AttendanceRangePreset;
    from: string;
    to: string;
  }>(() => ({
    preset: "last7Days",
    ...resolvePresetRange("last7Days", timezone),
  }));
  const [manualOpen, setManualOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<AttendanceShiftView | null>(null);
  const [voidTarget, setVoidTarget] = useState<AttendanceShiftView | null>(null);
  const [voidError, setVoidError] = useState<unknown>();
  const [reviewTarget, setReviewTarget] = useState<AttendanceAdjustmentView | null>(null);
  const [voidForm] = Form.useForm<VoidFormValues>();

  const timeline = useDriverAttendanceTimeline(driverId, range.from, range.to, timezone);

  const submitManualShift = async (payload: AttendanceManualShiftPayload) => {
    const { expectedVersion, ...base } = payload;
    const body: ManualShiftRequest = base;
    if (editingShift) {
      const updateBody: UpdateShiftRequest = {
        ...body,
        expectedVersion: expectedVersion ?? editingShift.version,
      };
      await timeline.updateShift(editingShift.id, updateBody);
    } else {
      await timeline.createManualShift(body);
    }
    messageApi.success(t("driverAttendance.manual.saved"));
    setManualOpen(false);
    setEditingShift(null);
  };

  const submitVoid = async (values: VoidFormValues) => {
    if (!voidTarget) return;
    setVoidError(undefined);
    try {
      await timeline.voidShift(voidTarget.id, { reason: values.reason.trim() });
      messageApi.success(t("driverAttendance.manual.saved"));
      setVoidTarget(null);
      voidForm.resetFields();
    } catch (error) {
      setVoidError(error);
    }
  };

  if (timeline.loading && !timeline.data) {
    return <Spin aria-label={t("driverAttendance.loading")} />;
  }

  if (timeline.error && !timeline.data) {
    const status = timeline.error instanceof ApiHttpError ? timeline.error.statusCode : undefined;
    if (status === 403) {
      return <Alert showIcon type="error" message={t("driverAttendance.forbidden")} />;
    }
    if (status === 404) {
      return <Alert showIcon type="error" message={t("driverAttendance.notFound")} />;
    }
    return (
      <QueryErrorState
        description={timeline.error instanceof Error ? timeline.error.message : undefined}
        onRetry={timeline.reload}
        retrying={timeline.loading}
      />
    );
  }

  if (!timeline.data) return null;

  return (
    <div className={styles.stack}>
      {messageContext}
      <div className={styles.toolbar}>
        <AttendanceRangePicker
          from={range.from}
          preset={range.preset}
          timeZone={timezone}
          to={range.to}
          onChange={(next) => setRange(next)}
        />
        <Space wrap>
          <Button
            icon={<ReloadOutlined />}
            loading={timeline.loading}
            onClick={timeline.reload}
          >
            {t("driverAttendance.refresh")}
          </Button>
          {canManage ? (
            <Button
              icon={<PlusOutlined />}
              type="primary"
              onClick={() => {
                setEditingShift(null);
                setManualOpen(true);
              }}
            >
              {t("driverAttendance.actions.manualShift")}
            </Button>
          ) : null}
        </Space>
      </div>

      {timeline.data.summary.pendingAdjustments > 0 ? (
        <Tag color="orange">
          {t("driverAttendance.overview.pendingBadge", { count: timeline.data.summary.pendingAdjustments })}
        </Tag>
      ) : null}

      <DriverAttendanceSummaryCards summary={timeline.data.summary} />

      {timeline.mutationError ? (
        <Alert
          showIcon
          type="error"
          message={t("driverAttendance.errors.mutationFailed")}
          description={normalizeHttpError(timeline.mutationError).message}
        />
      ) : null}

      <DriverAttendanceTimeline
        canManage={canManage}
        processing={timeline.mutating}
        timeline={timeline.data}
        onEditShift={(shift) => {
          setEditingShift(shift);
          setManualOpen(true);
        }}
        onVoidShift={(shift) => {
          setVoidError(undefined);
          voidForm.resetFields();
          setVoidTarget(shift);
        }}
        onReviewAdjustment={setReviewTarget}
      />

      <AttendanceManualShiftModal
        loading={timeline.mutating}
        mode={editingShift ? "edit" : "create"}
        open={manualOpen}
        shift={editingShift}
        timezone={timezone}
        onCancel={() => {
          setManualOpen(false);
          setEditingShift(null);
        }}
        onSubmit={submitManualShift}
      />

      <Modal
        destroyOnHidden
        confirmLoading={timeline.mutating}
        okButtonProps={{ danger: true }}
        okText={t("driverAttendance.actions.voidShift")}
        cancelText={t("driverAttendance.actions.cancel")}
        open={Boolean(voidTarget)}
        title={t("driverAttendance.actions.voidShift")}
        onCancel={() => {
          setVoidTarget(null);
          setVoidError(undefined);
        }}
        onOk={() => voidForm.submit()}
      >
        <Form<VoidFormValues> form={voidForm} layout="vertical" onFinish={submitVoid}>
          {voidError ? (
            <Alert
              showIcon
              style={{ marginBottom: 12 }}
              type="error"
              message={t("driverAttendance.errors.mutationFailed")}
              description={normalizeHttpError(voidError).message}
            />
          ) : null}
          {voidTarget ? (
            <p className={styles.muted}>
              {t("driverAttendance.timeline.shiftLabel", { date: voidTarget.workDate })}
            </p>
          ) : null}
          <Form.Item
            name="reason"
            label={t("driverAttendance.manual.reason")}
            rules={[{
              required: true,
              whitespace: true,
              message: t("driverAttendance.manual.reasonRequired"),
            }]}
          >
            <Input.TextArea maxLength={2000} placeholder={t("driverAttendance.manual.reasonPlaceholder")} rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      <AttendanceAdjustmentModal
        adjustment={reviewTarget}
        loading={timeline.mutating}
        mode="review"
        open={Boolean(reviewTarget)}
        timezone={timezone}
        onApprove={async (body) => {
          if (!reviewTarget) return;
          await timeline.approveAdjustment(reviewTarget.id, body);
          messageApi.success(t("driverAttendance.review.approved"));
          setReviewTarget(null);
        }}
        onCancel={() => setReviewTarget(null)}
        onReject={async (body) => {
          if (!reviewTarget) return;
          await timeline.rejectAdjustment(reviewTarget.id, body);
          messageApi.success(t("driverAttendance.review.rejected"));
          setReviewTarget(null);
        }}
      />
    </div>
  );
}
