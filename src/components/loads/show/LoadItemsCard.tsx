/**
 * Chi tiết hàng hóa của Load (GET/PUT /api/loads/{id}/items) trong tab Tổng quan.
 * Sửa được khi có quyền sửa Load và Load chưa giao/hoàn tất/hủy (backend chặn bằng LOAD_IMMUTABLE_STATUS).
 */
import { EditOutlined, InboxOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { Alert, App, Button, Card, Empty, Form, Modal, Skeleton, Space, Table, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { LoadItemsFields } from "@/components/loads/LoadItemsFields";
import { useLoadItems } from "@/hooks/loads/useLoadItems";
import type { Load } from "@/types/loads/load.types";
import type { LoadItemFormRow, LoadItemView } from "@/types/loads/loadItems.types";
import { apiErrorText } from "@/utils/apiErrorText";
import { toLoadItemFormRows, toLoadItemRequests } from "@/utils/loads/loadItemsPayload";
import { cubicFeetToCubicMeters, lbsToKg } from "@/utils/loads/loadUnits";
import { formatNumberVN } from "@/utils/vehicle";

const IMMUTABLE_STATUSES = new Set(["DELIVERED", "CANCELLED", "COMPLETED"]);
const kg = (lbs?: number | null) => (lbs != null ? `${formatNumberVN(lbsToKg(lbs))} kg` : "—");
const m3 = (cuft?: number | null) => (cuft != null ? `${formatNumberVN(cubicFeetToCubicMeters(cuft))} m³` : "—");

export function LoadItemsCard({ load }: { load: Load }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const loadId = String(load.id);
  const items = useLoadItems(loadId);
  const canEditLoad = useCan({ resource: "loads", action: "edit", params: { id: loadId } }).data?.can === true;
  const editable = canEditLoad && !IMMUTABLE_STATUSES.has(String(load.status).toUpperCase()) && !load.cancelledAt;
  const [open, setOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [form] = Form.useForm<{ items: LoadItemFormRow[] }>();

  const rows = items.data?.items ?? [];
  const columns: ColumnsType<LoadItemView> = [
    { key: "lineNo", title: t("loadShow.items.lineNo"), dataIndex: "lineNo", width: 56 },
    { key: "description", title: t("loadShow.items.description"), dataIndex: "description" },
    { key: "sku", title: t("loadShow.items.sku"), dataIndex: "sku", render: (value?: string | null) => value || "—" },
    { key: "quantity", title: t("loadShow.items.quantity"), align: "right",
      render: (_: unknown, row) => `${formatNumberVN(row.quantity)} ${t(`loadShow.items.units.${row.unit}`, { defaultValue: row.unit })}` },
    { key: "weight", title: t("loadShow.items.weight"), align: "right", render: (_: unknown, row) => kg(row.weightLbs) },
    { key: "volume", title: t("loadShow.items.volume"), align: "right", render: (_: unknown, row) => m3(row.volumeCuft) },
  ];

  const openEditor = () => {
    setSaveError(null);
    form.setFieldsValue({ items: toLoadItemFormRows(rows) });
    setOpen(true);
  };

  const save = async () => {
    const values = await form.validateFields();
    setSaveError(null);
    try {
      await items.replaceItems(toLoadItemRequests(values.items));
      message.success(t("loadShow.items.saved"));
      setOpen(false);
    } catch (error) {
      setSaveError(apiErrorText(error, t, t("loadShow.items.saveError")));
    }
  };

  const body = (() => {
    if (items.isLoading) return <Skeleton active paragraph={{ rows: 2 }} />;
    if (items.isError) {
      return (
        <Alert type="error" showIcon message={t("loadShow.items.loadError")} description={items.error?.message}
          action={<Button size="small" onClick={() => void items.refetch()}>{t("actions.retry")}</Button>} />
      );
    }
    if (!rows.length) return <Empty image={<InboxOutlined style={{ fontSize: 32 }} />} description={t("loadShow.items.empty")} />;
    return (
      <Table<LoadItemView>
        rowKey="id"
        size="small"
        columns={columns}
        dataSource={rows}
        pagination={false}
        scroll={{ x: "max-content" }}
        summary={() => (
          <Table.Summary.Row>
            <Table.Summary.Cell index={0} colSpan={4}><Typography.Text strong>{t("loadShow.items.total")}</Typography.Text></Table.Summary.Cell>
            <Table.Summary.Cell index={4} align="right">{kg(items.data?.totalWeightLbs)}</Table.Summary.Cell>
            <Table.Summary.Cell index={5} align="right">{m3(items.data?.totalVolumeCuft)}</Table.Summary.Cell>
          </Table.Summary.Row>
        )}
      />
    );
  })();

  return (
    <Card
      title={<Space><InboxOutlined />{t("loadShow.items.title")}</Space>}
      extra={editable && !items.isLoading && !items.isError ? (
        <Button icon={<EditOutlined />} onClick={openEditor} data-testid="load-items-edit">{t("loadShow.items.edit")}</Button>
      ) : null}
      data-testid="load-items-card"
    >
      {body}
      <Modal
        open={open}
        title={t("loadShow.items.title")}
        width={1040}
        okText={t("loadShow.items.save")}
        cancelText={t("loadShow.items.cancel")}
        confirmLoading={items.isSaving}
        onOk={() => void save()}
        onCancel={() => setOpen(false)}
        destroyOnClose
      >
        {saveError && <Alert type="error" showIcon message={saveError} style={{ marginBottom: 12 }} data-testid="load-items-save-error" />}
        <Form form={form} layout="vertical" preserve={false}>
          <LoadItemsFields
            loadWeightKg={load.weightLbs != null ? lbsToKg(load.weightLbs) : null}
            loadVolumeM3={load.volumeCuft != null ? cubicFeetToCubicMeters(load.volumeCuft) : null}
          />
        </Form>
      </Modal>
    </Card>
  );
}
