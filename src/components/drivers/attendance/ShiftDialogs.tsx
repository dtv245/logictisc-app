/** Ghi, sửa và hủy ca làm thay tài xế. Lần nào cũng phải ghi lý do để lưu lịch sử sửa công. */
import { useNotification } from "@refinedev/core";
import { Alert, Col, DatePicker, Form, Input, Row, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { EntityPicker } from "@/components/forms/EntityPicker";
import { FleetPicker } from "@/components/forms/FleetPicker";
import { NumberInput } from "@/components/forms/NumberInput";
import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import { useShiftMutation } from "@/hooks/drivers/useDriverShifts";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import type { ApiError } from "@/types/api.types";
import type { AttendanceShiftView, ManualShiftRequest } from "@/types/drivers/driver-attendance.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { ATTENDANCE_TIME_ZONE, toAttendanceApiInstant, toZonedDayjs } from "@/utils/drivers/attendance";
import { applyBackendFieldErrors, type FieldErrorFormTarget } from "@/utils/forms/backendFieldErrors";
import { DATE_TIME_DISPLAY_FORMAT } from "@/utils/forms/dateField";
import { numberRangeRule } from "@/utils/forms/fieldValidators";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { driverLabel } from "@/utils/forms/relationLabels";

interface ShiftFormValues extends Omit<ManualShiftRequest, "checkInAt" | "checkOutAt" | "timezone"> {
  checkInAt: Dayjs;
  checkOutAt: Dayjs;
  driverId?: string;
}

export interface ShiftDialogProps {
  /** Bỏ trống thì form có thêm ô chọn tài xế. */
  driverId?: string;
  onClose: () => void;
  open: boolean;
  shift?: AttendanceShiftView;
  /** Giờ ra và lý do điền sẵn cho ca quên chấm giờ ra. */
  suggestion?: { checkOutAt: string; reason: string };
}

const toFormValues = ({ shift, suggestion }: Pick<ShiftDialogProps, "shift" | "suggestion">): Partial<ShiftFormValues> =>
  shift
    ? {
        reason: suggestion?.reason,
        breakMinutes: shift.breakMinutes,
        checkInAt: toZonedDayjs(shift.checkInAt, ATTENDANCE_TIME_ZONE),
        checkInLocation: shift.checkInLocation ?? undefined,
        checkOutAt: toZonedDayjs(shift.checkOutAt ?? suggestion?.checkOutAt, ATTENDANCE_TIME_ZONE),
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

const useSaveShift = (onClose: () => void) => {
  const { t } = useTranslation();
  const { open } = useNotification();
  const { error, isHalfDone, isLoading, mutateAsync } = useShiftMutation();
  return {
    alert: error ? (
      <Alert
        description={isHalfDone ? t("driverAttendance.form.halfDone") : undefined}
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

/** Có `shift` là sửa ca đó (hoặc ghi giờ ra nếu ca còn mở), không có là ghi ca mới. */
export const ShiftFormModal = ({ driverId, onClose, open, shift, suggestion }: ShiftDialogProps) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const [form] = Form.useForm<ShiftFormValues>();
  const discard = useFormDiscardConfirm(form, () => {
    form.resetFields();
    onClose();
  });
  const { alert, isLoading, save } = useSaveShift(onClose);
  const text = (key: string) => t(`driverAttendance.form.${key}`);
  const isClosing = Boolean(shift) && shift?.status !== "COMPLETED";

  const submit = ({ driverId: chosenDriver, ...values }: ShiftFormValues) =>
    guard(async () => {
      const owner = driverId ?? chosenDriver;
      if (!owner) return;
      try {
        await save({ body: toRequest(values), driverId: owner, shift }, text("saved"));
      } catch (reason) {
        applyBackendFieldErrors(form as unknown as FieldErrorFormTarget, (reason as ApiError).errors ?? {});
      }
    });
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
    <ResourceModalFrame
      cancelText={t("common.cancel")}
      confirmLoading={isLoading}
      destroyOnHidden
      okText={t("actions.save")}
      onCancel={discard.onCancel}
      onOk={() => form.submit()}
      open={open}
      size="wide"
      title={text(isClosing ? "closeTitle" : shift ? "editTitle" : "createTitle")}
    >
      {alert ?? (isClosing ? <Alert message={text("closeHint")} showIcon style={{ marginBottom: 16 }} type="info" /> : null)}
      <Form<ShiftFormValues>
        form={form}
        initialValues={toFormValues({ shift, suggestion })}
        layout="vertical"
        onFinish={(values) => void submit(values)}
        onKeyDown={preventEnterSubmit}
        scrollToFirstError={{ block: "center" }}
        validateTrigger="onBlur"
      >
        {driverId === undefined ? (
          <Form.Item label={text("driver")} name="driverId" rules={[{ message: text("driverRequired"), required: true }]}>
            <EntityPicker labelFormat={driverLabel} placeholder={text("chooseDriver")} resource="drivers" />
          </Form.Item>
        ) : null}
        <Row gutter={[16, 0]}>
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
            <Form.Item
              label={text("breakMinutes")}
              name="breakMinutes"
              rules={[numberRangeRule({ max: 1440, message: t("forms.validation.range", { max: 1440, min: 0 }), min: 0 })]}
            >
              <NumberInput precision={0} unit={text("minutes")} />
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
    </ResourceModalFrame>
  );
};

export const VoidShiftModal = ({ driverId, onClose, open, shift }: ShiftDialogProps) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const { date } = useDriverFormat();
  const [form] = Form.useForm<{ reason: string }>();
  const discard = useFormDiscardConfirm(form, () => {
    form.resetFields();
    onClose();
  });
  const { alert, isLoading, save } = useSaveShift(onClose);
  const submit = ({ reason }: { reason: string }) => {
    if (!driverId || !shift) return;
    // Lỗi đã hiện ngay trong cửa sổ.
    void guard(() => save({ driverId, reason: reason.trim(), shift }, t("driverAttendance.void.done"))).catch(() => undefined);
  };

  return (
    <ResourceModalFrame
      cancelText={t("driverAttendance.void.keep")}
      confirmLoading={isLoading}
      destroyOnHidden
      okButtonProps={{ danger: true }}
      okText={t("driverAttendance.void.action")}
      onCancel={discard.onCancel}
      onOk={() => form.submit()}
      open={open}
      size="compact"
      title={t("driverAttendance.void.title", { date: shift ? date(shift.workDate) : "" })}
    >
      {alert}
      <Typography.Paragraph>{t("driverAttendance.void.description")}</Typography.Paragraph>
      <Form form={form} layout="vertical" onFinish={submit} onKeyDown={preventEnterSubmit} validateTrigger="onBlur">
        <ReasonField />
      </Form>
    </ResourceModalFrame>
  );
};
