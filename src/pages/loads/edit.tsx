/**
 * Sửa đơn hàng: cùng form với trang tạo. Tự nạp dữ liệu, giữ bản đang sửa khi người khác vừa lưu (409),
 * và chặn ngay tại trang với đơn ở trạng thái cuối (backend trả 422 LOAD_IMMUTABLE_STATUS).
 */
import { useForm } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { Alert, Button, Card, Flex, Form, Skeleton, Typography } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { FormDrawerFrame } from "@/components/crud/FormDrawerFrame";
import { LoadForm } from "@/components/loads/form/LoadForm";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { loadShowPath, routes } from "@/constants/routes";
import { useResourceEditContract } from "@/hooks/crud/useResourceEditContract";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useDiscardConfirm } from "@/hooks/ui/useDiscardConfirm";
import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import { ApiHttpError } from "@/lib/httpError";
import type { ApiError } from "@/types/api.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { applyBackendFieldErrors, hasBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { crudSuccessNotification, isVersionConflictError } from "@/utils/forms/crudNotifications";
import { allowUnsavedNavigation } from "@/utils/forms/unsavedGuardBypass";
import { isLoadEditable } from "@/utils/loads/loadMutability";
import { loadStatusLabel } from "@/utils/loads/loadStatusLabel";
import { fromLoadApiUnits, toLoadApiUnits } from "@/utils/loads/loadUnits";
import { readBackgroundLocation } from "@/utils/router/backgroundLocation";

export interface LoadEditProps {
  /** Mở dạng ngăn 680px phía trên trang nền (mục 6.3). */
  inDrawer?: boolean;
}

export const LoadEdit = ({ inDrawer = false }: LoadEditProps = {}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const background = readBackgroundLocation(location);
  const { t } = useTranslation();
  const { money } = useLoadFormat();
  const guard = useSubmitGuard();
  const list = routes.resources.loads.list;

  const { form, formProps, saveButtonProps, queryResult } = useForm<BaseRecord, ApiError, Record<string, unknown>>({
    action: "edit",
    redirect: inDrawer ? false : "show",
    resource: "loads",
    warnWhenUnsavedChanges: true,
    onMutationSuccess: (result) => {
      allowUnsavedNavigation();
      if (inDrawer) {
        if (background) navigate(-1);
        else {
          const savedId = result?.data?.id;
          navigate(savedId ? loadShowPath(String(savedId)) : list);
        }
      }
    },
    // C-08 / L-13: lỗi ô chỉ dưới ô, sửa trùng chỉ ở hộp so sánh; lỗi chung báo một chỗ ở góc.
    errorNotification: (error) => {
      if (hasBackendFieldErrors(error) || isVersionConflictError(error)) return false;
      return createApiErrorNotification(error, t, { key: "update-loads", operation: "update", resourceLabel: t("resources.loads") });
    },
    successNotification: (data, values) =>
      crudSuccessNotification({
        action: "update",
        key: "update-loads",
        record: (data?.data as Record<string, unknown> | undefined) ?? (values as Record<string, unknown> | undefined),
        resource: "loads",
        t,
      }),
    onMutationError: (error) => {
      applyBackendFieldErrors(form, error.errors ?? {});
      if (isVersionConflictError(error)) {
        contract.reportError(error);
      }
    },
  });

  const load = queryResult?.data?.data as Record<string, unknown> | undefined;
  // Form hiển thị km/kg/m³; bản ghi và payload PUT giữ dặm/lbs/ft³ của backend.
  const contract = useResourceEditContract("loads", form, load, { toFormValues: fromLoadApiUnits });
  const formValues = useMemo(() => fromLoadApiUnits(load), [load]);
  const detail = load?.id ? loadShowPath(String(load.id)) : list;
  const closeDrawer = () => {
    if (background) navigate(-1);
    else navigate(detail);
  };
  const discard = useDiscardConfirm(inDrawer ? closeDrawer : () => navigate(detail));
  const watchedCost = Number(Form.useWatch("deliveryCostAmount", { form, preserve: true }));
  const watchedCurrency = String(Form.useWatch("deliveryCostCurrency", { form, preserve: true }) ?? "VND");

  const error = queryResult?.error;
  const errorContent = error instanceof ApiHttpError && error.statusCode === 403 ? (
    <ForbiddenState />
  ) : error && !load ? (
    <QueryErrorState
      description={apiErrorText(error, t, t("crud.loadError"))}
      onRetry={() => void queryResult?.refetch()}
      retrying={Boolean(queryResult?.isFetching)}
    />
  ) : null;

  if (errorContent && !inDrawer) return errorContent;

  const number = load?.number === undefined ? "" : String(load.number);
  const editable = Boolean(load && isLoadEditable(load));
  const content = errorContent ?? (!load ? (
    <Card><Skeleton active paragraph={{ rows: 8 }} /></Card>
  ) : !isLoadEditable(load) ? (
    <Alert
      action={<LinkButton to={detail}>{t("loads.immutable.backToDetail")}</LinkButton>}
      className="action-alert"
      data-testid="load-immutable-alert"
      description={t("loads.immutable.description")}
      message={t("loads.immutable.title", { status: loadStatusLabel(String(load.status ?? ""), t) })}
      showIcon
      type="warning"
    />
  ) : (
    <>
      {contract.feedback}
      <LoadForm
        form={form}
        inDrawer={inDrawer}
        initialValues={formValues ?? {}}
        isEdit
        onFinish={(values) =>
          void guard(() =>
            formProps.onFinish?.(contract.prepare(toLoadApiUnits(values, contract.getRecord()))),
          ).catch(() => undefined)
        }
        onValuesChange={(changed, values) => {
          contract.onValuesChange(changed, values);
          formProps.onValuesChange?.(changed, values);
        }}
        renderActions={() => (
          <Flex gap={8} vertical>
            <Button block type="primary" {...saveButtonProps}>{t("loadForm.save.update")}</Button>
            <Button block disabled={Boolean(saveButtonProps.disabled)} onClick={discard.onCancel}>{t("actions.cancel")}</Button>
          </Flex>
        )}
      />
    </>
  ));

  if (inDrawer) {
    return (
      <FormDrawerFrame
        footer={
          <>
            <Flex align="center" gap={12} wrap>
              <Button disabled={Boolean(saveButtonProps.disabled)} onClick={discard.onCancel}>{t("actions.cancel")}</Button>
              {editable && watchedCost > 0 ? (
                <Typography.Text className="tabular-nums" strong data-testid="load-drawer-total">
                  {money(watchedCost, watchedCurrency)}
                </Typography.Text>
              ) : null}
            </Flex>
            {editable ? (
              <Button type="primary" {...saveButtonProps}>{t("loadForm.save.update")}</Button>
            ) : null}
          </>
        }
        onClose={discard.onCancel}
        testId="load-edit-page"
        title={t("loadForm.editTitle", { number })}
      >
        <Flex gap={16} vertical>{content}</Flex>
      </FormDrawerFrame>
    );
  }

  return (
    <div className="resource-list-page" data-testid="load-edit-page">
      <PageHeader
        breadcrumb={[
          <Link key="loads" to={list}>{t("navigation.items.loads")}</Link>,
          <Link key="load" to={detail}>{number}</Link>,
          t("actions.edit"),
        ]}
        onBack={() => navigate(detail)}
        title={t("loadForm.editTitle", { number })}
      />
      {content}
    </div>
  );
};
