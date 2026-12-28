/**
 * Sửa đơn hàng: cùng form với trang tạo. Tự nạp dữ liệu, giữ bản đang sửa khi người khác vừa lưu (409),
 * và chặn ngay tại trang với đơn ở trạng thái cuối (backend trả 422 LOAD_IMMUTABLE_STATUS).
 */
import { useForm } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { Alert, Button, Card, Flex, Skeleton } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

import { LoadForm } from "@/components/loads/form/LoadForm";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { loadShowPath, routes } from "@/constants/routes";
import { useResourceEditContract } from "@/hooks/crud/useResourceEditContract";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useDiscardConfirm } from "@/hooks/ui/useDiscardConfirm";
import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import { ApiHttpError } from "@/lib/httpError";
import type { ApiError } from "@/types/api.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { applyBackendFieldErrors, hasBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { allowUnsavedNavigation } from "@/utils/forms/unsavedGuardBypass";
import { isLoadEditable } from "@/utils/loads/loadMutability";
import { loadStatusLabel } from "@/utils/loads/loadStatusLabel";
import { fromLoadApiUnits, toLoadApiUnits } from "@/utils/loads/loadUnits";

export const LoadEdit = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const guard = useSubmitGuard();

  const { form, formProps, saveButtonProps, queryResult } = useForm<BaseRecord, ApiError, Record<string, unknown>>({
    action: "edit",
    redirect: "show",
    resource: "loads",
    warnWhenUnsavedChanges: true,
    onMutationSuccess: () => allowUnsavedNavigation(),
    // Lỗi từng ô hiện ngay dưới ô nhập; thông báo chung chỉ cho lỗi không gắn được vào ô nào.
    errorNotification: (error) => {
      if (hasBackendFieldErrors(error)) return false;
      return createApiErrorNotification(error, t, { operation: "update", resourceLabel: t("resources.loads") });
    },
    onMutationError: (error) => {
      applyBackendFieldErrors(form, error.errors ?? {});
      contract.reportError(error);
    },
  });

  const load = queryResult?.data?.data as Record<string, unknown> | undefined;
  // Form hiển thị km/kg/m³; bản ghi và payload PUT giữ dặm/lbs/ft³ của backend.
  const contract = useResourceEditContract("loads", form, load, { toFormValues: fromLoadApiUnits });
  const formValues = useMemo(() => fromLoadApiUnits(load), [load]);
  const list = routes.resources.loads.list;
  const detail = load?.id ? loadShowPath(String(load.id)) : list;
  const discard = useDiscardConfirm(() => navigate(detail));

  const error = queryResult?.error;
  if (error instanceof ApiHttpError && error.statusCode === 403) return <ForbiddenState />;
  if (error && !load) {
    return (
      <QueryErrorState
        description={apiErrorText(error, t, t("crud.loadError"))}
        onRetry={() => void queryResult?.refetch()}
        retrying={Boolean(queryResult?.isFetching)}
      />
    );
  }

  const number = load?.number === undefined ? "" : String(load.number);

  return (
    <main className="resource-list-page" data-testid="load-edit-page">
      <PageHeader
        breadcrumb={[
          t("navigation.zones.operations"),
          <Link key="loads" to={list}>{t("navigation.items.loads")}</Link>,
          <Link key="load" to={detail}>{number}</Link>,
          t("actions.edit"),
        ]}
        onBack={() => navigate(detail)}
        showTitle
        title={t("loadForm.editTitle", { number })}
      />
      {!load ? (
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
                <Button block type="primary" {...saveButtonProps}>{t("crud.saveChanges")}</Button>
                <Button block disabled={Boolean(saveButtonProps.disabled)} onClick={discard.onCancel}>{t("actions.cancel")}</Button>
              </Flex>
            )}
          />
        </>
      )}
    </main>
  );
};
