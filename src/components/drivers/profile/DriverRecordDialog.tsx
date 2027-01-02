/** Mọi cửa sổ của một mục hồ sơ: thêm, sửa, xem, xem số đầy đủ và ngưng dùng. */
import { useNotification } from "@refinedev/core";
import { Alert, Descriptions, Drawer, Form, Modal, Skeleton, Typography } from "antd";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { AccidentPlaceAutofill } from "@/components/drivers/profile/AccidentPlaceAutofill";
import { DriverRecordFields } from "@/components/drivers/profile/DriverRecordFields";
import { DRIVER_RECORD_SECTIONS, SENSITIVE_FIELDS, type SensitiveSectionKey } from "@/constants/driverRecords";
import { useDriverDocuments } from "@/hooks/drivers/useDriverDocuments";
import { useDriverProfileRequest } from "@/hooks/drivers/useDriverProfileRequest";
import { useDriverRecordMutation } from "@/hooks/drivers/useDriverRecords";
import { useDriverRecordText } from "@/hooks/drivers/useDriverRecordText";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useDialogSession } from "@/hooks/ui/useDialogSession";
import type { ApiError } from "@/types/api.types";
import type { DriverRecordAction } from "@/types/drivers/driverRecordAction.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { toFormValues, toRequestBody, visibleFields, type DriverRecordRow } from "@/utils/drivers/driverRecordValues";
import { applyBackendFieldErrors, hasBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

interface DialogProps {
  action: DriverRecordAction;
  driverId: string;
  onClose: () => void;
  open: boolean;
}

const useSaved = (onClose: () => void) => {
  const { t } = useTranslation();
  const { open } = useNotification();
  return (key: "deactivated" | "saved") => {
    open?.({ message: t(`driverProfile.feedback.${key}`), type: "success" });
    onClose();
  };
};

const SaveError = ({ error }: { error: unknown }) => {
  const { t } = useTranslation();
  return error ? (
    <Alert
      message={apiErrorText(error, t, t("driverProfile.errors.saveFailed"))}
      showIcon
      style={{ marginBottom: 16 }}
      type="error"
    />
  ) : null;
};

const RecordForm = ({ action, driverId, onClose, open }: DialogProps) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const [form] = Form.useForm<Record<string, unknown>>();
  const discard = useFormDiscardConfirm(form, onClose);
  const { error, isLoading, mutateAsync } = useDriverRecordMutation(driverId);
  const done = useSaved(onClose);
  const { record, section } = action;
  const { fields } = DRIVER_RECORD_SECTIONS[section];
  const documents = useDriverDocuments(driverId, open && fields.some(({ kind }) => kind === "document"));
  // Chưa có tệp nào để chọn thì không hỏi; giá trị đang lưu vẫn được gửi lại nguyên vẹn.
  const shown = visibleFields(fields, action.kind === "edit").filter(({ kind }) => kind !== "document" || documents.length > 0);

  const submit = (values: Record<string, unknown>) =>
    guard(async () => {
      try {
        await mutateAsync({ body: toRequestBody(fields, values, record), recordId: record?.id, section });
        done("saved");
      } catch (reason) {
        applyBackendFieldErrors(form, (reason as ApiError).errors ?? {});
      }
    });

  const generalError =
    error && !hasBackendFieldErrors(error as ApiError)
      ? apiErrorText(error, t, t("driverProfile.errors.saveFailed"))
      : null;

  return (
    <ResourceModalFrame
      cancelText={t("common.cancel")}
      confirmLoading={isLoading}
      destroyOnHidden
      errorAlert={generalError}
      okText={t("actions.save")}
      onCancel={discard.onCancel}
      onOk={() => form.submit()}
      open={open}
      size={shown.length <= 4 ? "compact" : "wide"}
      title={t(`driverProfile.${action.kind === "edit" ? "edit" : "add"}.${section}`)}
    >
      <Form
        form={form}
        initialValues={toFormValues(fields, record)}
        layout="vertical"
        onFinish={(values: Record<string, unknown>) => void submit(values)}
        onKeyDown={preventEnterSubmit}
        scrollToFirstError={{ block: "center" }}
        validateTrigger="onBlur"
      >
        {section === "accidents" ? <AccidentPlaceAutofill form={form} /> : null}
        <DriverRecordFields documents={documents} fields={shown} form={form} />
      </Form>
    </ResourceModalFrame>
  );
};

const RecordDetails = ({ action, onClose, open }: DialogProps) => {
  const { t } = useTranslation();
  const { fieldName, text } = useDriverRecordText();
  const { record = {}, section } = action;
  return (
    <Drawer onClose={onClose} open={open} title={t(`driverProfile.sections.${section}`)} width={480}>
      <Descriptions
        className="resource-detail-view"
        column={1}
        items={visibleFields(DRIVER_RECORD_SECTIONS[section].fields, true)
          .filter(({ kind }) => kind !== "trip" && kind !== "truck")
          .map((field) => ({ children: text(field, record), key: field.key, label: fieldName(field.key) }))}
        size="small"
      />
    </Drawer>
  );
};

/** Số đầy đủ chỉ nằm trong ngăn này, đóng ngăn là mất: không đưa vào bộ nhớ đệm của app. */
const SensitiveNumbers = ({ action, driverId }: Pick<DialogProps, "action" | "driverId">) => {
  const { t } = useTranslation();
  const { fieldName } = useDriverRecordText();
  const { record, section } = action;
  const recordId = record?.id ?? "";
  const load = useCallback(
    (signal: AbortSignal): Promise<object> =>
      section === "profile"
        ? driverProfileApi.getSensitiveProfile(driverId, signal)
        : driverProfileApi.getSensitiveRecord(driverId, section as Exclude<SensitiveSectionKey, "profile">, recordId, signal),
    [driverId, recordId, section],
  );
  const { data, error, loading } = useDriverProfileRequest(load);

  if (loading) return <Skeleton active paragraph={{ rows: 2 }} title={false} />;
  if (error || !data) return <Alert message={apiErrorText(error, t, t("crud.loadError"))} showIcon type="error" />;
  const numbers = data as DriverRecordRow;
  return (
    <Descriptions
      className="resource-detail-view"
      column={1}
      items={SENSITIVE_FIELDS.filter((key) => key in numbers).map((key) => ({
        children: numbers[key] ? <Typography.Text copyable>{String(numbers[key])}</Typography.Text> : "—",
        key,
        label: fieldName(key),
      }))}
      size="small"
    />
  );
};

const SensitiveDrawer = ({ action, driverId, onClose, open }: DialogProps) => {
  const { t } = useTranslation();
  return (
    <Drawer destroyOnHidden onClose={onClose} open={open} title={t("driverProfile.actions.sensitiveTitle")} width={480}>
      <Alert message={t("driverProfile.sensitiveNotice")} showIcon style={{ marginBottom: 16 }} type="info" />
      <SensitiveNumbers action={action} driverId={driverId} />
    </Drawer>
  );
};

const DeactivateRecord = ({ action, driverId, onClose, open }: DialogProps) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const { error, isLoading, mutateAsync } = useDriverRecordMutation(driverId);
  const done = useSaved(onClose);
  const group = action.section === "accidents" ? "cancelAccident" : "deactivate";
  const submit = () =>
    guard(() =>
      mutateAsync({ recordId: action.record?.id, section: action.section }).then(() => done("deactivated"), () => undefined),
    );

  return (
    <Modal
      cancelText={t("common.cancel")}
      confirmLoading={isLoading}
      okButtonProps={{ danger: true }}
      okText={t(`driverProfile.confirm.${group}.ok`)}
      onCancel={onClose}
      onOk={() => void submit()}
      open={open}
      title={t(`driverProfile.confirm.${group}.title`)}
    >
      <SaveError error={error} />
      {t(`driverProfile.confirm.${group}.description`)}
    </Modal>
  );
};

const DIALOGS = {
  create: RecordForm,
  deactivate: DeactivateRecord,
  edit: RecordForm,
  sensitive: SensitiveDrawer,
  view: RecordDetails,
} as const;

interface DriverRecordDialogProps {
  /** Việc đang làm; bỏ trống là đóng cửa sổ. */
  action?: DriverRecordAction;
  driverId: string;
  onClose: () => void;
}

export const DriverRecordDialog = ({ action, driverId, onClose }: DriverRecordDialogProps) => {
  const { id, shown } = useDialogSession(action);
  if (!shown) return null;

  const Dialog = DIALOGS[shown.kind];
  return (
    <Dialog
      action={shown}
      driverId={driverId}
      key={id}
      onClose={onClose}
      open={action !== undefined}
    />
  );
};
