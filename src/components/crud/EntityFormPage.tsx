/** Trang tạo và trang sửa của một đối tượng có form riêng: tên trang, đường dẫn, các tình trạng tải và lưu. */
import { useForm } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { Card, Skeleton } from "antd";
import type { ComponentType, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { findNavTrail } from "@/config/navigation";
import { recordPath, routes } from "@/constants/routes";
import { useResourceEditContract } from "@/hooks/crud/useResourceEditContract";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useDiscardConfirm } from "@/hooks/ui/useDiscardConfirm";
import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import { buildResourceMutation } from "@/lib/crud/resourceMutation";
import { ApiHttpError } from "@/lib/httpError";
import type { ApiError } from "@/types/api.types";
import type { EntityFormProps } from "@/types/crud/entityForm.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { applyBackendFieldErrors, hasBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { crudSuccessNotification, isVersionConflictError } from "@/utils/forms/crudNotifications";
import { allowUnsavedNavigation } from "@/utils/forms/unsavedGuardBypass";

type Values = Record<string, unknown>;
export type EntityResource = "customers" | "drivers" | "invoices" | "loads" | "payments" | "terminals" | "trips" | "trucks";
type FieldErrors = Record<string, string[] | undefined>;

interface EntityPageProps {
  Form: ComponentType<EntityFormProps>;
  /** Lỗi của ô mà backend chỉ báo bằng mã lỗi, ví dụ mã đã có người dùng. */
  fieldErrorsOf?: (error: ApiError) => FieldErrors;
  resource: EntityResource;
}

export interface EntityFormFrameProps {
  backTo: string;
  children: ReactNode;
  description?: ReactNode;
  /** Đường dẫn tới bản ghi đang sửa. */
  record?: ReactNode;
  resource: EntityResource;
  title: string;
}

/** Đường dẫn, tên trang và nút quay lại, dùng chung cho mọi trang thêm và sửa. */
export const EntityFormFrame = ({ backTo, children, description, record, resource, title }: EntityFormFrameProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const trail = (findNavTrail(resource) ?? []).map((key) => t(key));
  const list = <Link key="list" to={routes.resources[resource].list}>{trail.at(-1)}</Link>;
  return (
    <main className="resource-list-page" data-testid={`${resource}-form-page`}>
      <PageHeader
        breadcrumb={[...trail.slice(0, -1), list, ...(record ? [record, t("actions.edit")] : [title])]}
        description={description}
        onBack={() => navigate(backTo)}
        showTitle
        title={title}
      />
      {children}
    </main>
  );
};

interface EntityCreatePageProps extends EntityPageProps {
  description?: string;
  /** Giá trị điền sẵn, ví dụ khách của trang vừa mở. */
  initialValues?: Values;
  title: string;
}

export const EntityCreatePage = ({ description, fieldErrorsOf, Form, initialValues, resource, title }: EntityCreatePageProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const guard = useSubmitGuard();
  const list = routes.resources[resource].list;
  const discard = useDiscardConfirm(() => navigate(list));
  const resourceLabel = t(`notifications.resourceNames.${resource}`, { defaultValue: resource });
  const { form, formProps, saveButtonProps } = useForm<BaseRecord, ApiError, Values>({
    action: "create",
    // C-08 / L-13: lỗi của ô chỉ hiện dưới ô; lỗi chung hiện một chỗ ở góc màn hình.
    errorNotification: (error) => {
      const mapped = error ? { ...error.errors, ...fieldErrorsOf?.(error) } : undefined;
      if (hasBackendFieldErrors({ errors: mapped })) return false;
      return createApiErrorNotification(error, t, { key: `create-${resource}`, operation: "create", resourceLabel });
    },
    onMutationError: (error) => applyBackendFieldErrors(form, { ...error.errors, ...fieldErrorsOf?.(error) }),
    onMutationSuccess: () => allowUnsavedNavigation(),
    redirect: "show",
    resource,
    successNotification: (data) =>
      crudSuccessNotification({
        action: "create",
        key: `create-${resource}`,
        record: data?.data as Values | undefined,
        resource,
        resourceLabel,
        t,
      }),
    warnWhenUnsavedChanges: true,
  });

  return (
    <EntityFormFrame backTo={list} description={description} resource={resource} title={title}>
      <Form
        form={form}
        initialValues={initialValues}
        onCancel={discard.onCancel}
        onFinish={(values) =>
          void guard(() => formProps.onFinish?.(buildResourceMutation(resource, values))).catch(() => undefined)
        }
        onValuesChange={formProps.onValuesChange}
        saveButtonProps={saveButtonProps}
      />
    </EntityFormFrame>
  );
};

interface EntityEditPageProps extends EntityPageProps {
  /** Lời giải thích thay cho form khi bản ghi không sửa được nữa. */
  lockedOf?: (record: Values) => ReactNode;
  /** Tên bản ghi trên đường dẫn và trong tên trang. */
  nameOf: (record: Values) => string;
  titleOf: (name: string) => string;
}

export const EntityEditPage = ({ fieldErrorsOf, Form, lockedOf, nameOf, resource, titleOf }: EntityEditPageProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const guard = useSubmitGuard();
  const resourceLabel = t(`notifications.resourceNames.${resource}`, { defaultValue: resource });
  const { form, formProps, queryResult, saveButtonProps } = useForm<BaseRecord, ApiError, Values>({
    action: "edit",
    // C-08 / L-13: lỗi của ô chỉ dưới ô, sửa trùng chỉ hiện hộp so sánh; lỗi chung chỉ báo ở góc.
    errorNotification: (error) => {
      const mapped = error ? { ...error.errors, ...fieldErrorsOf?.(error) } : undefined;
      if (hasBackendFieldErrors({ errors: mapped }) || isVersionConflictError(error)) return false;
      return createApiErrorNotification(error, t, { key: `update-${resource}`, operation: "update", resourceLabel });
    },
    onMutationError: (error) => {
      const mapped = { ...error.errors, ...fieldErrorsOf?.(error) };
      applyBackendFieldErrors(form, mapped);
      if (isVersionConflictError(error)) {
        contract.reportError(error);
      }
    },
    onMutationSuccess: () => allowUnsavedNavigation(),
    redirect: "show",
    resource,
    successNotification: (data, values) =>
      crudSuccessNotification({
        action: "update",
        key: `update-${resource}`,
        record: (data?.data as Values | undefined) ?? (values as Values | undefined),
        resource,
        resourceLabel,
        t,
      }),
    warnWhenUnsavedChanges: true,
  });
  const record = queryResult?.data?.data as Values | undefined;
  const contract = useResourceEditContract(resource, form, record);
  const { list, show } = routes.resources[resource];
  const detail = record?.id ? recordPath(show, String(record.id)) : list;
  const discard = useDiscardConfirm(() => navigate(detail));

  const error = queryResult?.error;
  if (error instanceof ApiHttpError && error.statusCode === 403) return <ForbiddenState />;
  if (error && !record) {
    return (
      <QueryErrorState
        description={apiErrorText(error, t, t("crud.loadError"))}
        onRetry={() => void queryResult?.refetch()}
        retrying={Boolean(queryResult?.isFetching)}
      />
    );
  }

  const name = record ? nameOf(record) : "";
  const locked = record && lockedOf?.(record);
  return (
    <EntityFormFrame
      backTo={detail}
      record={<Link key="record" to={detail}>{name}</Link>}
      resource={resource}
      title={titleOf(name)}
    >
      {locked || (record ? (
        <>
          {contract.feedback}
          <Form
            form={form}
            initialValues={record}
            isEdit
            onCancel={discard.onCancel}
            onFinish={(values) =>
              void guard(() => formProps.onFinish?.(contract.prepare(values))).catch(() => undefined)
            }
            onValuesChange={(changed, values) => {
              contract.onValuesChange(changed, values);
              formProps.onValuesChange?.(changed, values);
            }}
            saveButtonProps={saveButtonProps}
          />
        </>
      ) : (
        <Card>
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      ))}
    </EntityFormFrame>
  );
};
