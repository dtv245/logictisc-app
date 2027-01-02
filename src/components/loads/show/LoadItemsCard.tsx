/**
 * Từng dòng hàng của đơn (GET/PUT /api/loads/{id}/items).
 * Sửa được khi có quyền sửa đơn và đơn chưa giao, chưa hoàn tất, chưa hủy (backend cũng chặn).
 */
import { EditOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { Alert, App, Button, Card, Form, Skeleton, Table, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { LoadItemsFields } from "@/components/loads/LoadItemsFields";
import { EmptyState } from "@/components/ui/EmptyState";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useLoadItems } from "@/hooks/loads/useLoadItems";
import type { Load } from "@/types/loads/load.types";
import type { LoadItemFormRow, LoadItemView } from "@/types/loads/loadItems.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { isLoadFinalStatus } from "@/utils/loads/loadMutability";
import { toLoadItemFormRows, toLoadItemRequests } from "@/utils/loads/loadItemsPayload";
import { cubicFeetToCubicMeters, lbsToKg } from "@/utils/loads/loadUnits";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

export function LoadItemsCard({ load }: { load: Load }) {
  const { i18n, t } = useTranslation();
  const number = (value: number) => value.toLocaleString(toIntlLocale(i18n.language));
  const kg = (lbs?: number | null) => (lbs != null ? `${number(lbsToKg(lbs))} kg` : "—");
  const m3 = (cuft?: number | null) => (cuft != null ? `${number(cubicFeetToCubicMeters(cuft))} m³` : "—");
  const { message } = App.useApp();
  const guard = useSubmitGuard();
  const loadId = String(load.id);
  const items = useLoadItems(loadId);
  const canEditLoad = useCan({ resource: "loads", action: "edit", params: { id: loadId } }).data?.can === true;
  const editable = canEditLoad && !isLoadFinalStatus(load.status) && !load.cancelledAt;
  const [open, setOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [form] = Form.useForm<{ items: LoadItemFormRow[] }>();
  const discard = useFormDiscardConfirm(form, () => {
    form.resetFields();
    setOpen(false);
  });

  const rows = items.data?.items ?? [];
  const columns: ColumnsType<LoadItemView> = [
    { key: "lineNo", title: t("loadDetail.items.lineNo"), dataIndex: "lineNo", width: 80 },
    { key: "description", title: t("loadDetail.items.description"), dataIndex: "description" },
    { key: "sku", title: t("loadDetail.items.sku"), dataIndex: "sku", render: (value?: string | null) => value || "—" },
    { key: "quantity", title: t("loadDetail.items.quantity"), align: "right",
      render: (_: unknown, row) => `${number(row.quantity)} ${t(`loadDetail.items.units.${row.unit}`, { defaultValue: row.unit })}` },
    { key: "weight", title: t("loadDetail.items.weight"), align: "right", render: (_: unknown, row) => kg(row.weightLbs) },
    { key: "volume", title: t("loadDetail.items.volume"), align: "right", render: (_: unknown, row) => m3(row.volumeCuft) },
  ];

  const openEditor = () => {
    setSaveError(null);
    discard.resetDirty();
    form.resetFields();
    form.setFieldsValue({ items: toLoadItemFormRows(rows) });
    setOpen(true);
  };

  const save = () =>
    guard(async () => {
      const values = await form.validateFields();
      setSaveError(null);
      try {
        await items.replaceItems(toLoadItemRequests(values.items));
        discard.resetDirty();
        message.success(t("loadDetail.items.saved"));
        setOpen(false);
      } catch (error) {
        setSaveError(apiErrorText(error, t, t("loadDetail.items.saveError")));
      }
    }).catch(() => undefined);

  const body = (() => {
    if (items.isLoading) return <Skeleton active className="table-card__state" paragraph={{ rows: 2 }} title={false} />;
    if (items.isError) {
      return (
        <Alert className="table-card__state" type="error" showIcon message={t("loadDetail.items.loadError")} description={items.error?.message}
          action={<Button size="small" onClick={() => void items.refetch()}>{t("actions.retry")}</Button>} />
      );
    }
    if (!rows.length) return <EmptyState description={t("loadDetail.items.empty")} />;
    return (
      <Table<LoadItemView>
        rowKey="id"
        size="middle"
        columns={columns}
        dataSource={rows}
        pagination={false}
        scroll={{ x: "max-content" }}
        summary={() => (
          <Table.Summary.Row>
            <Table.Summary.Cell index={0} colSpan={4}><Typography.Text strong>{t("loadDetail.items.total")}</Typography.Text></Table.Summary.Cell>
            <Table.Summary.Cell index={4} align="right">{kg(items.data?.totalWeightLbs)}</Table.Summary.Cell>
            <Table.Summary.Cell index={5} align="right">{m3(items.data?.totalVolumeCuft)}</Table.Summary.Cell>
          </Table.Summary.Row>
        )}
      />
    );
  })();

  return (
    <Card
      className="table-card"
      title={t("loadDetail.items.title")}
      extra={editable && !items.isLoading && !items.isError ? (
        <Button icon={<EditOutlined />} onClick={openEditor} data-testid="load-items-edit">{t("loadDetail.items.edit")}</Button>
      ) : null}
      data-testid="load-items-card"
    >
      {body}
      <ResourceModalFrame
        open={open}
        title={t("loadDetail.items.title")}
        width={1040}
        okText={t("loadDetail.items.save")}
        cancelText={t("actions.cancel")}
        confirmLoading={items.isSaving}
        errorAlert={saveError ? <span data-testid="load-items-save-error">{saveError}</span> : null}
        onOk={() => void save()}
        onCancel={discard.onCancel}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onKeyDown={preventEnterSubmit} onValuesChange={discard.markDirty} scrollToFirstError validateTrigger="onBlur">
          <LoadItemsFields
            loadWeightKg={load.weightLbs != null ? lbsToKg(load.weightLbs) : null}
            loadVolumeM3={load.volumeCuft != null ? cubicFeetToCubicMeters(load.volumeCuft) : null}
          />
        </Form>
      </ResourceModalFrame>
    </Card>
  );
}
