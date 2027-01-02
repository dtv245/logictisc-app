/**
 * Sự cố của đơn (GET /api/loads/{id}/exceptions, POST .../{exceptionId}/resolve).
 * Đơn không có sự cố thì không có thẻ này; báo sự cố mới bằng nút ở đầu trang.
 */
import { Alert, App, Button, Card, Form, Input, Table, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { useCanEditLoad } from "@/components/loads/useCanEditLoad";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useLoadExceptions } from "@/hooks/loads/useLoadTracking";
import type { ApiError } from "@/types/api.types";
import type { LoadExceptionView } from "@/types/loads/loadTracking.types";
import { applyBackendFieldErrors, hasBackendFieldErrors, type FieldErrorFormTarget } from "@/utils/forms/backendFieldErrors";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

const TEXT_MAX = 1000;

export function LoadExceptionsCard({ loadId }: { loadId: string }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const guard = useSubmitGuard();
  const { dayTime } = useLoadFormat();
  const canEdit = useCanEditLoad();
  const exceptions = useLoadExceptions(loadId);
  const [resolving, setResolving] = useState<LoadExceptionView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form] = Form.useForm<{ resolution: string }>();
  const discard = useFormDiscardConfirm(form, () => setResolving(null));

  const typeLabel = (type: string) => t(`loadDetail.exceptions.types.${type}`, { defaultValue: type });

  if (exceptions.isError) {
    return (
      <Alert
        action={<Button onClick={exceptions.refetch} size="small">{t("actions.retry")}</Button>}
        description={apiErrorText(exceptions.error, t, t("loadDetail.exceptions.loadError"))}
        id="load-exceptions"
        message={t("loadDetail.exceptions.loadError")}
        showIcon
        type="error"
      />
    );
  }
  if (exceptions.items.length === 0) return null;

  const openResolve = (item: LoadExceptionView) => {
    discard.resetDirty();
    form.resetFields();
    setError(null);
    setResolving(item);
  };
  const resolve = ({ resolution }: { resolution: string }) =>
    guard(async () => {
      if (!resolving) return;
      setError(null);
      try {
        await exceptions.resolve(resolving.id, resolution.trim());
        discard.resetDirty();
        message.success(t("loadDetail.exceptions.resolvedOk"));
        setResolving(null);
      } catch (failure) {
        const apiError = failure as ApiError;
        if (hasBackendFieldErrors(apiError)) {
          applyBackendFieldErrors(form as unknown as FieldErrorFormTarget, apiError.errors ?? {});
          setError(null);
          return;
        }
        setError(apiErrorText(failure, t, t("loadDetail.exceptions.saveError")));
      }
    });

  const columns: ColumnsType<LoadExceptionView> = [
    { key: "at", title: t("loadDetail.exceptions.occurredAt"), width: 130, render: (_, item) => dayTime(item.occurredAt) },
    {
      key: "type",
      title: t("loadDetail.exceptions.type"),
      width: 190,
      render: (_, item) => (
        <TwoLineCell
          main={typeLabel(item.type)}
          sub={item.reportedByName ? `${t("loadDetail.exceptions.reportedBy")}: ${item.reportedByName}` : null}
        />
      ),
    },
    {
      key: "reason",
      title: t("loadDetail.exceptions.reason"),
      render: (_, item) => (
        <TwoLineCell
          main={item.reason}
          sub={
            item.resolution
              ? [`${t("loadDetail.exceptions.resolution")}: ${item.resolution}`, item.resolvedAt && dayTime(item.resolvedAt)]
                  .filter(Boolean)
                  .join(", ")
              : null
          }
        />
      ),
    },
    {
      key: "status",
      title: t("loadDetail.exceptions.status"),
      width: 130,
      render: (_, item) => (
        <StatusTag
          label={t(item.resolved ? "loadDetail.exceptions.resolved" : "loadDetail.exceptions.open")}
          tone={item.resolved ? "success" : "error"}
        />
      ),
    },
    ...(canEdit
      ? [{
          key: "actions",
          width: 120,
          render: (_: unknown, item: LoadExceptionView) =>
            item.resolved ? null : (
              <Button data-testid={`load-exception-resolve-${item.id}`} onClick={() => openResolve(item)} size="small">
                {t("loadDetail.exceptions.resolve")}
              </Button>
            ),
        }]
      : []),
  ];

  return (
    <Card className="table-card" data-testid="load-exceptions" id="load-exceptions" title={t("loadDetail.exceptions.title")}>
      <Table<LoadExceptionView>
        columns={columns}
        dataSource={[...exceptions.items].sort((a, b) => Number(a.resolved) - Number(b.resolved))}
        pagination={false}
        rowKey="id"
        scroll={{ x: "max-content" }}
        size="middle"
      />
      <ResourceModalFrame
        cancelText={t("actions.cancel")}
        confirmLoading={exceptions.isSaving}
        destroyOnHidden
        errorAlert={error}
        okText={t("loadDetail.exceptions.resolve")}
        onCancel={discard.onCancel}
        onOk={() => form.submit()}
        open={resolving !== null}
        size="compact"
        title={resolving ? typeLabel(resolving.type) : ""}
      >
        <Typography.Paragraph type="secondary">{resolving?.reason}</Typography.Paragraph>
        <Form
          form={form}
          layout="vertical"
          onFinish={(values) => void resolve(values)}
          onKeyDown={preventEnterSubmit}
          onValuesChange={discard.markDirty}
          scrollToFirstError
          validateTrigger="onBlur"
        >
          <Form.Item
            label={t("loadDetail.exceptions.resolution")}
            name="resolution"
            rules={[{ required: true, whitespace: true, message: t("loadDetail.exceptions.resolutionRequired") }]}
          >
            <Input.TextArea maxLength={TEXT_MAX} rows={3} showCount />
          </Form.Item>
        </Form>
      </ResourceModalFrame>
    </Card>
  );
}
