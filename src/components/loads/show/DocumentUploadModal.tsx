import { Button, Form, Input, Select, Upload, message } from "antd";
import type { UploadFile } from "antd/es/upload/interface";
import { Inbox, Upload as UploadIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { applyBackendFieldErrors, hasBackendFieldErrors, type FieldErrorFormTarget } from "@/utils/forms/backendFieldErrors";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { useDocumentUpload } from "@/hooks/documents/useDocumentUpload";
import { DOCUMENT_UPLOAD_CONTRACT_CONFIRMED } from "@/api/documents/documents.api";
import type { Document, DocumentType } from "@/types/documents/document.types";
import { DOCUMENT_TYPES, documentTypeLabel } from "@/utils/documents/documentDisplay";

export interface DocumentUploadModalProps {
  trigger?: (show: () => void) => React.ReactNode;
  defaultValues?: {
    type?: DocumentType;
    loadId?: string;
    truckId?: string;
    employeeId?: string;
    description?: string;
  };
  onSuccess?: (document: Document) => void;
}

interface FormValues {
  file?: unknown;
  type: DocumentType;
  description?: string;
  loadId?: string;
  truckId?: string;
  employeeId?: string;
}

export const DocumentUploadModal = (props: DocumentUploadModalProps) =>
  DOCUMENT_UPLOAD_CONTRACT_CONFIRMED ? <ConfirmedDocumentUploadModal {...props} /> : null;

const ConfirmedDocumentUploadModal = ({
  trigger,
  defaultValues,
  onSuccess,
}: DocumentUploadModalProps) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const [open, setOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [form] = Form.useForm<FormValues>();
  const handleClose = () => {
    if (isLoading) return;
    setOpen(false);
    setSubmitError(null);
    form.resetFields();
    setFileList([]);
  };
  const discard = useFormDiscardConfirm(form, handleClose);

  const { upload, isLoading } = useDocumentUpload({
    onSuccess: (doc) => {
      discard.resetDirty();
      message.success(t("documents.upload.uploadSuccess"));
      handleClose();
      onSuccess?.(doc);
    },
    onError: (err) => {
      if (hasBackendFieldErrors(err)) {
        applyBackendFieldErrors(form as unknown as FieldErrorFormTarget, err.errors ?? {});
        setSubmitError(null);
        return;
      }
      setSubmitError(apiErrorText(err, t, t("documents.upload.uploadFailed")));
    },
  });

  const handleOpen = () => {
    discard.resetDirty();
    setSubmitError(null);
    form.resetFields();
    if (defaultValues) {
      form.setFieldsValue(defaultValues);
    }
    setFileList([]);
    setOpen(true);
  };

  const handleSubmit = () =>
    void guard(async () => {
      setSubmitError(null);
      try {
        const values = await form.validateFields();
        const rawFile = (fileList[0]?.originFileObj ?? fileList[0]) as unknown as File | undefined;

        if (!rawFile) {
          form.setFields([
            {
              name: "file",
              errors: [t("documents.upload.fileRequired")],
            },
          ]);
          return;
        }

        await upload({
          file: rawFile,
          type: values.type,
          description: values.description,
          loadId: values.loadId,
          truckId: values.truckId,
          employeeId: values.employeeId,
        });
      } catch {
        // Form validation errors or upload error handled in hook
      }
    });

  const typeOptions = DOCUMENT_TYPES.map((value) => ({ label: documentTypeLabel(value, t), value }));

  return (
    <>
      {trigger ? (
        trigger(handleOpen)
      ) : (
        <Button
          icon={<UploadIcon />}
          onClick={handleOpen}
          type="primary"
        >
          {t("documents.upload.button")}
        </Button>
      )}

      <ResourceModalFrame
        confirmLoading={isLoading}
        destroyOnHidden
        errorAlert={submitError}
        okButtonProps={{ disabled: isLoading }}
        okText={t("documents.upload.submit")}
        onCancel={discard.onCancel}
        onOk={handleSubmit}
        open={open}
        size="wide"
        title={t("documents.upload.title")}
      >
        <Form
          form={form}
          initialValues={defaultValues}
          layout="vertical"
          onKeyDown={preventEnterSubmit}
          onValuesChange={discard.markDirty}
          scrollToFirstError
          validateTrigger="onBlur"
        >
          <Form.Item
            name="file"
            label={t("documents.upload.file")}
            required
          >
            <Upload.Dragger
              beforeUpload={(file) => {
                setFileList([file]);
                form.setFields([{ name: "file", errors: [] }]);
                return false;
              }}
              fileList={fileList}
              maxCount={1}
              onRemove={() => {
                setFileList([]);
              }}
            >
              <p className="ant-upload-drag-icon">
                <Inbox aria-hidden size={40} strokeWidth={1.25} />
              </p>
              <p className="ant-upload-text">
                {t("documents.upload.draggerText")}
              </p>
              <p className="ant-upload-hint">
                {t("documents.upload.draggerHint")}
              </p>
            </Upload.Dragger>
          </Form.Item>

          <Form.Item
            label={t("documents.upload.type")}
            name="type"
            rules={[
              {
                required: true,
                message: t("documents.upload.typeRequired"),
              },
            ]}
          >
            <Select
              options={typeOptions}
              placeholder={t("documents.upload.typePlaceholder")}
            />
          </Form.Item>

          <Form.Item
            label={t("documents.upload.description")}
            name="description"
          >
            <Input.TextArea
              placeholder={t("documents.upload.descriptionPlaceholder")}
              rows={3}
            />
          </Form.Item>

          <Form.Item
            label={t("documents.upload.loadId")}
            name="loadId"
          >
            <Input placeholder="load-id" />
          </Form.Item>

          <Form.Item
            label={t("documents.upload.truckId")}
            name="truckId"
          >
            <Input placeholder="truck-id" />
          </Form.Item>

          <Form.Item
            label={t("documents.upload.employeeId")}
            name="employeeId"
          >
            <Input placeholder="employee-id" />
          </Form.Item>
        </Form>
      </ResourceModalFrame>
    </>
  );
};
