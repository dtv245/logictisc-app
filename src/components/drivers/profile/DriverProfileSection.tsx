import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Button,
  Descriptions,
  Drawer,
  Empty,
  Form,
  Modal,
  Popconfirm,
  Space,
  Spin,
  Table,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined, EyeOutlined, EditOutlined, StopOutlined } from "@ant-design/icons";

import { ApiHttpError } from "@/lib/httpError";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { createListPaginationConfig, DEFAULT_LIST_PAGE_SIZE } from "@/constants/pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { ForbiddenState, NotFoundState, QueryErrorState } from "@/components/ui/ErrorStates";
import { useAbortableRequest } from "@/hooks/drivers/useAbortableRequest";
import { useDriverProfileRequest } from "@/hooks/drivers/useDriverProfileRequest";
import type {
  DriverProfileSectionDefinition,
  ProfileRow,
} from "@/components/drivers/profile/driverProfileSections";
import type { PagedResponse } from "@/types/drivers/driver-profile.types";
import {
  buildRequestBody,
  fieldName,
  formatFieldValue,
  getErrorMessage,
  getErrorStatus,
  type ModalMode,
  normalizeInitialValues,
  stringValue,
  visibleFields,
} from "@/components/drivers/profile/driverProfileFields";
import {
  FormModal,
  FormModalBody,
  MutationError,
} from "@/components/drivers/profile/DriverProfileFormModal";
import { SensitiveDrawer } from "@/components/drivers/profile/DriverSensitiveDrawer";

interface DriverProfileSectionProps {
  definition: DriverProfileSectionDefinition;
  driverId?: string;
  canEdit?: boolean;
  isAdmin?: boolean;
}

const isPagedProfileData = (value: ProfileRow | PagedResponse<ProfileRow>): value is PagedResponse<ProfileRow> =>
  Array.isArray(value.items) && typeof value.totalItems === "number" && typeof value.currentPage === "number";

export function DriverProfileSection({ definition, driverId, canEdit = false, isAdmin = false }: DriverProfileSectionProps) {
  const { t, i18n } = useTranslation();
  const [messageApi, messageContext] = message.useMessage();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_LIST_PAGE_SIZE);
  const detailRequest = useAbortableRequest<ProfileRow>();
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<ModalMode>("create");
  const [selected, setSelected] = useState<ProfileRow>();
  const [mutationError, setMutationError] = useState<unknown>();
  const [mutationLoading, setMutationLoading] = useState(false);
  const [sensitiveOpen, setSensitiveOpen] = useState(false);
  const sensitiveRequest = useAbortableRequest<Record<string, unknown>>();
  const [form] = Form.useForm<Record<string, unknown>>();
  const loadData = useCallback((signal: AbortSignal) => {
    if (definition.isSingle) {
      return driverId && definition.getSingle
        ? definition.getSingle(driverId, signal)
        : Promise.reject(new Error("DRIVER_ID_REQUIRED"));
    }
    return driverId && definition.list
      ? definition.list(driverId, page, pageSize, signal)
      : Promise.reject(new Error("DRIVER_ID_REQUIRED"));
  }, [definition, driverId, page, pageSize]);

  const request = useDriverProfileRequest<ProfileRow | PagedResponse<ProfileRow>>(loadData, Boolean(driverId));
  const singleMissing = definition.isSingle && getErrorStatus(request.error) === 404;
  // The driver itself is loaded before its tabs render, so a 404 here means the
  // sub-resource has no data (or is not deployed) — not that the driver is missing.
  const sectionMissing = !definition.isSingle && getErrorStatus(request.error) === 404;
  const rows = useMemo(() => {
    if (!request.data) return [];
    if (definition.isSingle) return isPagedProfileData(request.data) ? [] : [request.data];
    if (isPagedProfileData(request.data)) return request.data.items;
    return [];
  }, [definition.isSingle, request.data]);
  const pageInfo = !definition.isSingle && request.data && isPagedProfileData(request.data) ? request.data : undefined;
  const fields = visibleFields(definition, formMode);

  const openCreate = () => {
    setFormMode("create");
    setSelected(undefined);
    setMutationError(undefined);
    form.resetFields();
    setFormOpen(true);
  };

  const openEdit = (row?: ProfileRow) => {
    setFormMode("edit");
    setSelected(row);
    setMutationError(undefined);
    form.resetFields();
    form.setFieldsValue(normalizeInitialValues(row, visibleFields(definition, "edit")) as never);
    setFormOpen(true);
  };

  const openDetail = async (row: ProfileRow) => {
    if (definition.isSingle || !driverId || !definition.getOne || typeof row.id !== "string") {
      detailRequest.show(row);
      return;
    }
    const { getOne } = definition;
    const rowId = row.id;
    await detailRequest.run((signal) => getOne(driverId, rowId, signal));
  };

  const submit = async (values: Record<string, unknown>) => {
    if (!driverId || !canEdit) return;
    const body = buildRequestBody(values, fields);
    setMutationLoading(true);
    setMutationError(undefined);
    try {
      if (definition.isSingle) {
        if (!definition.saveSingle) return;
        await definition.saveSingle(driverId, body);
      } else if (formMode === "create") {
        if (!definition.create) return;
        await definition.create(driverId, body);
      } else {
        if (!definition.update || typeof selected?.id !== "string") return;
        await definition.update(driverId, selected.id, body);
      }
      messageApi.success(t("driverProfile.feedback.saved"));
      setFormOpen(false);
      request.reload();
    } catch (reason) {
      setMutationError(reason);
      if (reason instanceof ApiHttpError && reason.errors) {
        applyBackendFieldErrors(form, reason.errors);
      }
    } finally {
      setMutationLoading(false);
    }
  };

  const deactivate = async (row: ProfileRow) => {
    if (!canEdit || !driverId || !definition.deactivate || typeof row.id !== "string") return;
    setMutationLoading(true);
    setMutationError(undefined);
    try {
      await definition.deactivate(driverId, row.id);
      messageApi.success(t("driverProfile.feedback.deactivated"));
      request.reload();
    } catch (reason) {
      setMutationError(reason);
    } finally {
      setMutationLoading(false);
    }
  };

  const showSensitive = async (row?: ProfileRow) => {
    if (!isAdmin || !driverId || !definition.sensitive) return;
    const { sensitive } = definition;
    setSensitiveOpen(true);
    await sensitiveRequest.run((signal) => sensitive(driverId, typeof row?.id === "string" ? row.id : undefined, signal));
  };

  const closeSensitive = () => {
    sensitiveRequest.reset();
    setSensitiveOpen(false);
  };

  const valueCell = (key: string, row: ProfileRow) => {
    if (key === "licenseNumber") {
      const value = stringValue(row[key]);
      return value ? `****${value.slice(-4)}` : "—";
    }
    return formatFieldValue(key, row[key], definition, i18n.language, t);
  };
  const columns: ColumnsType<ProfileRow> = [
    ...definition.columns.map((key) => ({
      title: key === "expiryStatus" ? t("driverProfile.fields.expiryStatus") : fieldName({ key }, t),
      dataIndex: key,
      key,
      render: (_value: unknown, row: ProfileRow) => valueCell(key, row),
    })),
    {
      title: t("common.actions"),
      key: "actions",
      fixed: "right",
      width: canEdit || (isAdmin && definition.sensitive) ? 210 : 120,
      render: (_value, row) => (
        <Space wrap>
          <Button aria-label={`${t("driverProfile.actions.view")} ${stringValue(row.id)}`} icon={<EyeOutlined />} onClick={() => void openDetail(row)} />
          {canEdit && definition.update ? <Button aria-label={`${t("actions.edit")} ${stringValue(row.id)}`} icon={<EditOutlined />} onClick={() => openEdit(row)} /> : null}
          {canEdit && definition.deactivate ? (
            <Popconfirm
              title={t("driverProfile.confirm.deactivateTitle")}
              description={t(definition.deactivateLabelKey ?? "driverProfile.confirm.deactivateDescription")}
              okText={t("driverProfile.actions.confirmDeactivate")}
              cancelText={t("common.cancel")}
              onConfirm={() => void deactivate(row)}
            >
              <Button aria-label={`${t("driverProfile.actions.deactivate")} ${stringValue(row.id)}`} danger icon={<StopOutlined />} loading={mutationLoading} />
            </Popconfirm>
          ) : null}
          {isAdmin && definition.sensitive ? <Button onClick={() => void showSensitive(row)}>{t("driverProfile.actions.viewSensitive")}</Button> : null}
        </Space>
      ),
    },
  ];

  if (request.loading) return <Spin aria-label={t("asyncState.loading")} />;
  if (request.error && !singleMissing && !sectionMissing) {
    if (getErrorStatus(request.error) === 403) return <ForbiddenState />;
    return <QueryErrorState description={getErrorMessage(request.error)} onRetry={request.reload} />;
  }

  if (definition.isSingle) {
    const row = request.data && !isPagedProfileData(request.data) ? request.data : undefined;
    return (
      <Space direction="vertical" size="middle" style={{ width: "100%" }}>
        {messageContext}
        {singleMissing ? <Alert type="info" showIcon message={t("driverProfile.feedback.profileNotCreated")} /> : null}
        {canEdit ? <div><Button type="primary" icon={<EditOutlined />} onClick={() => openEdit(row)}>{t(row ? "actions.edit" : "driverProfile.actions.createProfile")}</Button></div> : null}
        {mutationError ? <MutationError error={mutationError} /> : null}
        {row ? (
          <Descriptions bordered size="small" column={{ xs: 1, sm: 2, lg: 3 }} items={definition.fields.map((field) => ({
            key: field.key,
            label: fieldName(field, t),
            children: valueCell(field.key, row),
          }))} />
        ) : <Empty description={t("driverProfile.feedback.noProfileData")} />}
        {isAdmin && definition.sensitive ? <Button onClick={() => void showSensitive()}>{t("driverProfile.actions.viewSensitive")}</Button> : null}
        <FormModal
          form={form} fields={visibleFields(definition, "edit")} loading={mutationLoading}
          mode="edit" open={formOpen} t={t} onCancel={() => setFormOpen(false)} onFinish={submit} error={mutationError}
        />
        <SensitiveDrawer
          data={sensitiveRequest.data} error={sensitiveRequest.error} loading={sensitiveRequest.loading} open={sensitiveOpen}
          definition={definition} locale={i18n.language} t={t} onClose={closeSensitive}
        />
      </Space>
    );
  }

  return (
    <Space direction="vertical" size="middle" style={{ width: "100%" }}>
      {messageContext}
      {sectionMissing ? (
        <Alert
          type="info"
          showIcon
          message={t("driverProfile.feedback.sectionUnavailable")}
          description={t("driverProfile.feedback.sectionUnavailableDescription")}
          action={<Button size="small" onClick={request.reload}>{t("actions.retry")}</Button>}
        />
      ) : null}
      {mutationError ? <MutationError error={mutationError} /> : null}
      {canEdit && definition.create ? (
        <div><Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>{t("driverProfile.actions.add")}</Button></div>
      ) : null}
      <Table<ProfileRow>
        rowKey={(row) => stringValue(row.id)}
        dataSource={rows}
        columns={columns}
        loading={request.loading || mutationLoading}
        scroll={{ x: "max-content" }}
        locale={{ emptyText: <EmptyState description={t("driverProfile.feedback.noRecords")} /> }}
        pagination={{
          current: pageInfo?.currentPage ?? page,
          pageSize: pageInfo?.pageSize ?? pageSize,
          total: pageInfo?.totalItems ?? 0,
          responsive: true,
          ...createListPaginationConfig(t),
          onChange: (nextPage, nextPageSize) => {
            setPage(nextPageSize === pageSize ? nextPage : 1);
            setPageSize(nextPageSize);
          },
        }}
      />
      <Modal
        open={formOpen}
        title={t(formMode === "create" ? "driverProfile.actions.add" : "actions.edit")}
        onCancel={() => setFormOpen(false)}
        footer={null}
        destroyOnHidden
        width={720}
      >
        <FormModalBody
          form={form} fields={fields} loading={mutationLoading} mode={formMode} t={t}
          onCancel={() => setFormOpen(false)} onFinish={submit} error={mutationError}
        />
      </Modal>
      <Drawer
        open={Boolean(detailRequest.data || detailRequest.loading || detailRequest.error)}
        title={t("driverProfile.actions.recordDetails")}
        onClose={detailRequest.reset}
        width={Math.min(560, typeof window === "undefined" ? 560 : window.innerWidth - 24)}
        destroyOnHidden
      >
        {detailRequest.loading ? <Spin /> : null}
        {getErrorStatus(detailRequest.error) === 403 ? <ForbiddenState /> : null}
        {getErrorStatus(detailRequest.error) === 404 ? <NotFoundState /> : null}
        {detailRequest.error && ![403, 404].includes(getErrorStatus(detailRequest.error) ?? 0) ? <QueryErrorState description={getErrorMessage(detailRequest.error)} /> : null}
        {detailRequest.data ? <Descriptions bordered size="small" column={1} items={Object.entries(detailRequest.data).map(([key, value]) => ({
          key, label: key === "expiryStatus" ? t("driverProfile.fields.expiryStatus") : fieldName({ key }, t),
          children: formatFieldValue(key, value, definition, i18n.language, t),
        }))} /> : null}
      </Drawer>
      <SensitiveDrawer
        data={sensitiveRequest.data} error={sensitiveRequest.error} loading={sensitiveRequest.loading} open={sensitiveOpen}
        definition={definition} locale={i18n.language} t={t} onClose={closeSensitive}
      />
    </Space>
  );
}
