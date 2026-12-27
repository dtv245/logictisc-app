/** Ghi, sửa và hủy ca làm thay tài xế. Lần nào cũng phải ghi lý do để lưu lịch sử sửa công. */
import { useNotification } from "@refinedev/core";
import { Alert, Col, DatePicker, Form, Input, Modal, Row, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useTranslation } from "react-i18next";

import { FleetPicker } from "@/components/forms/FleetPicker";
import { NumberInput } from "@/components/forms/NumberInput";
import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import { useShiftMutation } from "@/hooks/drivers/useDriverShifts";
import type { ApiError } from "@/types/api.types";
import type { AttendanceShiftView, ManualShiftRequest } from "@/types/drivers/driver-attendance.types";
import { apiErrorText } from "@/utils/apiErrorText";
import { ATTENDANCE_TIME_ZONE, toAttendanceApiInstant, toZonedDayjs } from "@/utils/drivers/attendance";
import { applyBackendFieldErrors, type FieldErrorFormTarget } from "@/utils/forms/backendFieldErrors";
import { DATE_TIME_DISPLAY_FORMAT } from "@/utils/forms/dateField";

interface ShiftFormValues extends Omit<ManualShiftRequest, "checkInAt" | "checkOutAt" | "timezone"> {
  checkInAt: Dayjs;
  checkOutAt: Dayjs;
}

interface ShiftDialogProps {
  driverId: string;
  onClose: () => void;
  open: boolean;
  shift?: AttendanceShiftView;
}

const toFormValues = (shift?: AttendanceShiftView): Partial<ShiftFormValues> =>
  shift
    ? {
        breakMinutes: shift.breakMinutes,
        checkInAt: toZonedDayjs(shift.checkInAt, ATTENDANCE_TIME_ZONE),
        checkInLocation: shift.checkInLocation ?? undefined,
        checkOutAt: toZonedDayjs(shift.checkOutAt, ATTENDANCE_TIME_ZONE),
        checkOutLocation: shift.checkOutLocation ?? undefined,
        note: shift.checkOutNote ?? undefined,
        tripId: shift.tripId ?? undefined,
        truckId: shift.truckId ?? undefined,
      }
    : { breakMinutes: 0 };

const toRequest = ({ checkInAt, checkOutAt, ...values }: ShiftFormValues): ManualShiftRequest => {
  const text = (value?: string) => value?.trim() || undefined;
  return {
    breakMinutes: values.breakMinutes ?? 0,
    checkInAt: toAttendanceApiInstant(checkInAt, ATTENDANCE_TIME_ZONE),
    checkInLocation: text(values.checkInLocation),
    checkOutAt: toAttendanceApiInstant(checkOutAt, ATTENDANCE_TIME_ZONE),
    checkOutLocation: text(values.checkOutLocation),
    note: text(values.note),
    reason: values.reason.trim(),
    timezone: ATTENDANCE_TIME_ZONE,
    tripId: values.tripId || undefined,
    truckId: values.truckId || undefined,
  };
};

const useSaveShift = (driverId: string, onClose: () => void) => {
  const { t } = useTranslation();
  const { open } = useNotification();
  const { error, isLoading, mutateAsync } = useShiftMutation(driverId);
  return {
    alert: error ? (
      <Alert
        message={apiErrorText(error, t, t("driverAttendance.saveError"))}
        showIcon
        style={{ marginBottom: 16 }}
        type="error"
      />
    ) : null,
    isLoading,
    save: async (change: Parameters<typeof mutateAsync>[0], done: string) => {
      await mutateAsync(change);
      open?.({ message: done, type: "success" });
      onClose();
    },
  };
};

const ReasonField = () => {
  const { t } = useTranslation();
  return (
    <Form.Item
      extra={t("driverAttendance.form.reasonHint")}
      label={t("driverAttendance.form.reason")}
      name="reason"
      rules={[{ message: t("driverAttendance.form.reasonRequired"), required: true, whitespace: true }]}
    >
      <Input.TextArea autoSize={{ maxRows: 6, minRows: 2 }} maxLength={2000} />
    </Form.Item>
  );
};

/** Có `shift` là sửa ca đó, không có là ghi ca mới. */
export const ShiftFormModal = ({ driverId, onClose, open, shift }: ShiftDialogProps) => {
  const { t } = useTranslation();
  const [form] = Form.useForm<ShiftFormValues>();
  const { alert, isLoading, save } = useSaveShift(driverId, onClose);
  const text = (key: string) => t(`driverAttendance.form.${key}`);

  const submit = async (values: ShiftFormValues) => {
    if (isLoading) return;
    try {
      await save({ body: toRequest(values), shift }, text("saved"));
    } catch (reason) {
      applyBackendFieldErrors(form as unknown as FieldErrorFormTarget, (reason as ApiError).errors ?? {});
    }
  };
  const time = (name: "checkInAt" | "checkOutAt") => (
    <Col sm={12} xs={24}>
      <Form.Item
        dependencies={name === "checkOutAt" ? ["checkInAt"] : undefined}
        label={text(name)}
        name={name}
        rules={[
          { message: t("driverAttendance.form.timeRequired"), required: true },
          ({ getFieldValue }) => ({
            validator: (_, value?: Dayjs) => {
              const start = getFieldValue("checkInAt") as Dayjs | undefined;
              const isBackwards = name === "checkOutAt" && value && start && !value.isAfter(start);
              return isBackwards ? Promise.reject(new Error(text("outAfterIn"))) : Promise.resolve();
            },
          }),
        ]}
      >
        <DatePicker
          disabledDate={(date) => date.isAfter(dayjs(), "day")}
          format={DATE_TIME_DISPLAY_FORMAT}
          showTime={{ format: "HH:mm" }}
          style={{ width: "100%" }}
        />
      </Form.Item>
    </Col>
  );

  return (
    <Modal
      cancelText={t("common.cancel")}
      confirmLoading={isLoading}
      destroyOnHidden
      okText={t("actions.save")}
      onCancel={onClose}
      onOk={() => form.submit()}
      open={open}
      title={text(shift ? "editTitle" : "createTitle")}
      width={720}
    >
      {alert}
      <Form<ShiftFormValues>
        form={form}
        initialValues={toFormValues(shift)}
        layout="vertical"
        onFinish={(values) => void submit(values)}
        scrollToFirstError={{ block: "center" }}
      >
        <Row gutter={16}>
          {time("checkInAt")}
          {time("checkOutAt")}
          <Col sm={12} xs={24}>
            <Form.Item label={text("checkInLocation")} name="checkInLocation">
              <Input maxLength={255} />
            </Form.Item>
          </Col>
          <Col sm={12} xs={24}>
            <Form.Item label={text("checkOutLocation")} name="checkOutLocation">
              <Input maxLength={255} />
            </Form.Item>
          </Col>
          <Col sm={8} xs={24}>
            <Form.Item label={text("breakMinutes")} name="breakMinutes">
              <NumberInput max={1440} min={0} precision={0} unit={text("minutes")} />
            </Form.Item>
          </Col>
          <Col sm={8} xs={24}>
            <Form.Item label={text("truck")} name="truckId">
              <FleetPicker resource="trucks" />
            </Form.Item>
          </Col>
          <Col sm={8} xs={24}>
            <Form.Item label={text("trip")} name="tripId">
              <FleetPicker resource="trips" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item label={text("note")} name="note">
          <Input.TextArea autoSize={{ maxRows: 4, minRows: 1 }} maxLength={500} />
        </Form.Item>
        <ReasonField />
      </Form>
    </Modal>
  );
};

export const VoidShiftModal = ({ driverId, onClose, open, shift }: ShiftDialogProps) => {
  const { t } = useTranslation();
  const { date } = useDriverFormat();
  const [form] = Form.useForm<{ reason: string }>();
  const { alert, isLoading, save } = useSaveShift(driverId, onClose);
  const submit = ({ reason }: { reason: string }) => {
    if (!shift || isLoading) return;
    // Lỗi đã hiện ngay trong cửa sổ.
    void save({ reason: reason.trim(), shift }, t("driverAttendance.void.done")).catch(() => undefined);
  };

  return (
    <Modal
      cancelText={t("driverAttendance.void.keep")}
      confirmLoading={isLoading}
      destroyOnHidden
      okButtonProps={{ danger: true }}
      okText={t("driverAttendance.void.action")}
      onCancel={onClose}
      onOk={() => form.submit()}
      open={open}
      title={t("driverAttendance.void.title", { date: shift ? date(shift.workDate) : "" })}
    >
      {alert}
      <Typography.Paragraph>{t("driverAttendance.void.description")}</Typography.Paragraph>
      <Form form={form} layout="vertical" onFinish={submit}>
        <ReasonField />
      </Form>
    </Modal>
  );
};
