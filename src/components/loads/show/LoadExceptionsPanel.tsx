/**
 * Sự cố của Load (GET/POST /api/loads/{id}/exceptions, POST .../{exceptionId}/resolve).
 * Báo và xử lý sự cố cần quyền sửa Load; danh sách mới nhất trước, lọc Đang mở / Đã xử lý.
 */
import { PlusOutlined, WarningOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { Alert, App, Button, Card, DatePicker, Empty, Form, Input, Modal, Segmented, Select, Skeleton, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs, { type Dayjs } from "dayjs";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useLoadExceptions, type LoadExceptionFilter } from "@/hooks/loads/useLoadTracking";
import { LOAD_EXCEPTION_TYPES, type LoadExceptionType, type LoadExceptionView } from "@/types/loads/loadTracking.types";
import { apiErrorText } from "@/utils/apiErrorText";
import { formatDateTime } from "@/utils/formatters/dateTime";

export interface LoadExceptionsPanelProps {
  loadId: string;
}

interface ReportValues {
  type: LoadExceptionType;
  reason: string;
  occurredAt?: Dayjs | null;
}

export const LoadExceptionsPanel = ({ loadId }: LoadExceptionsPanelProps) => {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [filter, setFilter] = useState<LoadExceptionFilter>("ALL");
  const exceptions = useLoadExceptions(loadId, filter);
  const canEdit = useCan({ resource: "loads", action: "edit", params: { id: loadId } }).data?.can === true;
  const [reportOpen, setReportOpen] = useState(false);
  const [resolving, setResolving] = useState<LoadExceptionView | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [reportForm] = Form.useForm<ReportValues>();
  const [resolveForm] = Form.useForm<{ resolution: string }>();

  const typeLabel = (type: string) => t(`loadShow.exceptions.types.${type}`, { defaultValue: type });
  const close = () => { setReportOpen(false); setResolving(null); setFormError(null); };

  const submitReport = async () => {
    const values = await reportForm.validateFields();
    setFormError(null);
    try {
      await exceptions.report({
        type: values.type,
        reason: values.reason.trim(),
        occurredAt: values.occurredAt ? values.occurredAt.toISOString() : null,
      });
      message.success(t("loadShow.exceptions.reported"));
      close();
    } catch (failure) {
      setFormError(apiErrorText(failure, t, t("loadShow.exceptions.saveError")));
    }
  };

  const submitResolve = async () => {
    if (!resolving) return;
    const values = await resolveForm.validateFields();
    setFormError(null);
    try {
      await exceptions.resolve(resolving.id, values.resolution.trim());
      message.success(t("loadShow.exceptions.resolvedOk"));
      close();
    } catch (failure) {
      setFormError(apiErrorText(failure, t, t("loadShow.exceptions.saveError")));
    }
  };

  const columns: ColumnsType<LoadExceptionView> = [
    { key: "occurredAt", title: t("loadShow.exceptions.occurredAt"), dataIndex: "occurredAt", width: 150, render: (value: string) => formatDateTime(value) },
    { key: "type", title: t("loadShow.exceptions.type"), dataIndex: "type", width: 150, render: (type: string) => <Tag color="orange">{typeLabel(type)}</Tag> },
    { key: "reason", title: t("loadShow.exceptions.reason"), dataIndex: "reason",
      render: (reason: string, row) => (
        <Space direction="vertical" size={2}>
          <Typography.Text>{reason}</Typography.Text>
          {row.resolution && (
            <Typography.Text type="secondary">
              {t("loadShow.exceptions.resolution")}: {row.resolution}
              {row.resolvedAt ? ` · ${formatDateTime(row.resolvedAt)}` : ""}
            </Typography.Text>
          )}
        </Space>
      ) },
    { key: "reportedBy", title: t("loadShow.exceptions.reportedBy"), dataIndex: "reportedByName", width: 160, render: (name?: string | null) => name || "—" },
    { key: "status", title: t("loadShow.exceptions.status"), width: 120,
      render: (_: unknown, row) => (row.resolved
        ? <Tag color="success">{t("loadShow.exceptions.resolved")}</Tag>
        : <Tag color="error">{t("loadShow.exceptions.open")}</Tag>) },
    ...(canEdit ? [{
      key: "actions", title: "", width: 120,
      render: (_: unknown, row: LoadExceptionView) => (row.resolved ? null : (
        <Button size="small" onClick={() => { resolveForm.resetFields(); setFormError(null); setResolving(row); }}
          data-testid={`load-exception-resolve-${row.id}`}>
          {t("loadShow.exceptions.resolve")}
        </Button>
      )),
    }] : []),
  ];

  const openCount = exceptions.items.filter((item) => !item.resolved).length;

  const body = exceptions.isLoading ? <Skeleton active paragraph={{ rows: 3 }} /> : exceptions.isError ? (
    <Alert type="error" showIcon message={t("loadShow.exceptions.loadError")}
      description={apiErrorText(exceptions.error, t, t("loadShow.exceptions.loadError"))}
      action={<Button size="small" onClick={exceptions.refetch}>{t("actions.retry")}</Button>} />
  ) : exceptions.items.length === 0 ? (
    <Empty description={t("loadShow.exceptions.empty")} />
  ) : (
    <Table<LoadExceptionView> rowKey="id" size="small" columns={columns} dataSource={exceptions.items} pagination={false} scroll={{ x: "max-content" }} />
  );

  return (
    <Card
      title={<Space><WarningOutlined />{t("loadShow.exceptions.title")}{filter !== "RESOLVED" && openCount > 0 && <Tag color="error">{t("loadShow.exceptions.openCount", { count: openCount })}</Tag>}</Space>}
      extra={
        <Space wrap>
          <Segmented<LoadExceptionFilter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: "ALL", label: t("loadShow.exceptions.filterAll") },
              { value: "OPEN", label: t("loadShow.exceptions.filterOpen") },
              { value: "RESOLVED", label: t("loadShow.exceptions.filterResolved") },
            ]}
          />
          {canEdit && (
            <Button type="primary" icon={<PlusOutlined />} data-testid="load-exception-report"
              onClick={() => { reportForm.resetFields(); setFormError(null); setReportOpen(true); }}>
              {t("loadShow.exceptions.report")}
            </Button>
          )}
        </Space>
      }
      data-testid={`load-exceptions-panel-${loadId}`}
    >
      {body}
      <Modal
        open={reportOpen}
        title={t("loadShow.exceptions.report")}
        okText={t("loadShow.exceptions.report")}
        cancelText={t("loadShow.planning.cancel")}
        confirmLoading={exceptions.isSaving}
        onOk={() => void submitReport()}
        onCancel={close}
        destroyOnClose
      >
        {formError && <Alert type="error" showIcon message={formError} style={{ marginBottom: 12 }} data-testid="load-exception-error" />}
        <Form form={reportForm} layout="vertical" preserve={false} initialValues={{ type: "DELAY" }}>
          <Form.Item name="type" label={t("loadShow.exceptions.type")} rules={[{ required: true }]}>
            <Select options={LOAD_EXCEPTION_TYPES.map((type) => ({ value: type, label: typeLabel(type) }))} data-testid="load-exception-type" />
          </Form.Item>
          <Form.Item name="reason" label={t("loadShow.exceptions.reason")}
            rules={[{ required: true, whitespace: true, message: t("loadShow.exceptions.reasonRequired") }, { max: 1000 }]}>
            <Input.TextArea rows={3} maxLength={1000} showCount data-testid="load-exception-reason" />
          </Form.Item>
          <Form.Item name="occurredAt" label={t("loadShow.exceptions.occurredAt")} extra={t("loadShow.exceptions.occurredAtHint")}>
            <DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: "100%" }} disabledDate={(day) => day.isAfter(dayjs(), "day")} />
          </Form.Item>
        </Form>
      </Modal>
      <Modal
        open={Boolean(resolving)}
        title={resolving ? `${t("loadShow.exceptions.resolve")} · ${typeLabel(resolving.type)}` : ""}
        okText={t("loadShow.exceptions.resolve")}
        cancelText={t("loadShow.planning.cancel")}
        confirmLoading={exceptions.isSaving}
        onOk={() => void submitResolve()}
        onCancel={close}
        destroyOnClose
      >
        {resolving && <Typography.Paragraph type="secondary">{resolving.reason}</Typography.Paragraph>}
        {formError && <Alert type="error" showIcon message={formError} style={{ marginBottom: 12 }} data-testid="load-exception-error" />}
        <Form form={resolveForm} layout="vertical" preserve={false}>
          <Form.Item name="resolution" label={t("loadShow.exceptions.resolution")}
            rules={[{ required: true, whitespace: true, message: t("loadShow.exceptions.resolutionRequired") }, { max: 1000 }]}>
            <Input.TextArea rows={3} maxLength={1000} showCount data-testid="load-exception-resolution" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};
