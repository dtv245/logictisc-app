/**
 * Tạo đơn hàng trên một trang. Lưu xong thì sang màn Điều phối với đơn vừa tạo, hoặc ở lại nhập đơn kế tiếp.
 * Backend chỉ nhận đơn đủ trường bắt buộc, nên bản nháp được giữ trên trình duyệt này.
 */
import { useForm } from "@refinedev/antd";
import { useWarnAboutChange, type BaseRecord } from "@refinedev/core";
import { Alert, App, Button, Flex, Form, Tooltip, Typography } from "antd";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";

import { prepareCreateLoadValues } from "@/api/loads/geocode.api";
import { FormDrawerFrame } from "@/components/crud/FormDrawerFrame";
import { LoadCreateActions, type LoadCreateIntent } from "@/components/loads/form/LoadCreateActions";
import { LoadCreatedBanner, type CreatedLoad } from "@/components/loads/form/LoadCreatedBanner";
import { buildLoadCreatePayload } from "@/components/loads/form/loadCreatePayload";
import { LoadForm } from "@/components/loads/form/LoadForm";
import { loadCreateDefaults } from "@/components/loads/form/loadFormConfig";
import { PageHeader } from "@/components/ui/PageHeader";
import { routes } from "@/constants/routes";
import { restoreLoadDraftValues, useLoadDraft } from "@/hooks/loads/useLoadDraft";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useReplaceLoadItems } from "@/hooks/loads/useLoadItems";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useDiscardConfirm } from "@/hooks/ui/useDiscardConfirm";
import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import type { ApiError } from "@/types/api.types";
import type { LoadView } from "@/types/handoff.generated";
import type { LoadGoodsRow } from "@/types/loads/loadItems.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { applyBackendFieldErrors, hasBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { allowUnsavedNavigation } from "@/utils/forms/unsavedGuardBypass";
import { goodsTotals, toItemRows } from "@/utils/loads/loadGoods";
import { toLoadItemRequests } from "@/utils/loads/loadItemsPayload";
import { readBackgroundLocation } from "@/utils/router/backgroundLocation";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";

export interface LoadCreateProps {
  /** Mở dạng ngăn 680px phía trên trang nền (mục 6.3). */
  inDrawer?: boolean;
}

export const LoadCreate = ({ inDrawer = false }: LoadCreateProps = {}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const background = readBackgroundLocation(location);
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { setWarnWhen } = useWarnAboutChange();
  const { dayTime, money } = useLoadFormat();
  const employeeId = useCurrentUser().data?.employeeId;
  const draft = useLoadDraft();
  const replaceLoadItems = useReplaceLoadItems();
  const intent = useRef<LoadCreateIntent>("next");
  const guard = useSubmitGuard();
  const [savingAs, setSavingAs] = useState<LoadCreateIntent | null>(null);
  const [created, setCreated] = useState<CreatedLoad | null>(null);
  const [isDrawerReady, setIsDrawerReady] = useState(false);
  /** Đổi khóa để dựng lại form trống, kể cả các khối đang mở. */
  const [formKey, setFormKey] = useState(0);
  // Mở từ trang của một khách thì chọn sẵn khách đó.
  const customerId = useSearchParams()[0].get("customerId") ?? undefined;
  const customerValues = useMemo(() => (customerId ? { customerId } : undefined), [customerId]);
  const closeDrawer = () => {
    if (background) navigate(-1);
    else navigate(routes.resources.loads.list);
  };
  const discard = useDiscardConfirm(closeDrawer);

  const { form, formProps, onFinish } = useForm<LoadView & BaseRecord, ApiError, Record<string, unknown>>({
    action: "create",
    redirect: false,
    resource: "loads",
    // Ngăn 680 hỏi khi có thay đổi chưa lưu (mục 6.3); trang đầy đủ tự lưu nháp (L-11).
    warnWhenUnsavedChanges: inDrawer,
    // Lỗi từng ô hiện ngay dưới ô nhập; thông báo chung chỉ cho lỗi không gắn được vào ô nào.
    errorNotification: (error) => {
      if (hasBackendFieldErrors(error)) return false;
      return createApiErrorNotification(error, t, { operation: "create", resourceLabel: t("resources.loads") });
    },
    successNotification: false,
    onMutationError: (error) => applyBackendFieldErrors(form, error.errors ?? {}),
  });

  // Người đang nhập thường cũng là người điều phối đơn; vẫn đổi được.
  useEffect(() => {
    if (employeeId && !form.getFieldValue("assignedDispatcherId")) form.setFieldValue("assignedDispatcherId", employeeId);
  }, [employeeId, form, formKey]);

  const startNextLoad = () => {
    setWarnWhen(false);
    form.resetFields();
    setFormKey((current) => current + 1);
  };

  const create = async (values: Record<string, unknown>) => {
    const goods = values.items as LoadGoodsRow[] | undefined;
    const { volumeM3, weightKg } = goodsTotals(goods);
    const prepared = await prepareCreateLoadValues({ ...values, volumeM3, weightKg });
    const load = (await onFinish(buildLoadCreatePayload(prepared)))?.data;
    if (!load?.id) return;
    draft.clear();

    // Đơn đã tạo xong; dòng hàng lưu bằng một lệnh riêng nên lỗi ở đây không làm mất đơn.
    const items = toLoadItemRequests(toItemRows(goods));
    const itemsError = items.length === 0
      ? undefined
      : await replaceLoadItems(String(load.id), items).then(() => undefined, (error: unknown) => apiErrorText(error, t, t("loadForm.created.unknownReason")));

    if (intent.current === "dispatch" && !itemsError) {
      allowUnsavedNavigation();
      setWarnWhen(false);
      void message.success(t("loadForm.created.title", { number: load.number }));
      navigate(buildTmsUrl("dispatch", { shipmentId: String(load.id) }));
      return;
    }
    startNextLoad();
    setCreated({ load, ...(itemsError ? { itemsError } : {}) });
    window.scrollTo?.({ top: 0 });
  };

  const submit = (values: Record<string, unknown>) =>
    guard(async () => {
      setSavingAs(intent.current);
      try {
        await create(values);
      } catch {
        // onMutationError và errorNotification đã báo; form giữ nguyên để sửa rồi lưu lại.
      } finally {
        setSavingAs(null);
      }
    });

  const { offered } = draft;
  const readValues = () => form.getFieldsValue(true) as Record<string, unknown>;
  const saveDraft = () => {
    if (draft.save(readValues())) {
      setWarnWhen(false);
      void message.success(t("notifications.toasts.draftSaved"));
    }
  };
  const watchedCost = Number(Form.useWatch("deliveryCostAmount", { form, preserve: true }));
  const watchedCurrency = String(Form.useWatch("deliveryCostCurrency", { form, preserve: true }) ?? "VND");

  const body = (
    <>
      {created ? <LoadCreatedBanner created={created} onClose={() => setCreated(null)} /> : null}

      {offered ? (
        <Alert
          action={
            <Flex gap={8} wrap>
              <Button onClick={draft.clear}>{t("loadForm.draft.discard")}</Button>
              <Button
                onClick={() => {
                  form.setFieldsValue({ ...loadCreateDefaults(), ...restoreLoadDraftValues(offered) } as Parameters<typeof form.setFieldsValue>[0]);
                  draft.resume();
                }}
                type="primary"
              >
                {t("loadForm.draft.restore")}
              </Button>
            </Flex>
          }
          className="action-alert"
          data-testid="load-draft-banner"
          message={t("loadForm.draft.offered", { time: dayTime(offered.savedAt) })}
          showIcon
          type="info"
        />
      ) : null}

      <LoadForm
        form={form}
        inDrawer={inDrawer}
        initialValues={customerValues}
        key={formKey}
        onFinish={(values) => void submit(values)}
        onReadyChange={setIsDrawerReady}
        onValuesChange={(changed, values) => {
          formProps.onValuesChange?.(changed, values);
          draft.autosave(readValues);
        }}
        renderActions={(isReady) => (
          <LoadCreateActions
            isReady={isReady}
            onSave={(next) => {
              intent.current = next;
              form.submit();
            }}
            onSaveDraft={draft.available ? saveDraft : undefined}
            savingAs={savingAs}
          />
        )}
      />
    </>
  );

  if (inDrawer) {
    const isSaving = savingAs !== null;
    return (
      <FormDrawerFrame
        footer={
          <>
            <Flex align="center" gap={12} wrap>
              <Button disabled={isSaving} onClick={discard.onCancel}>{t("actions.cancel")}</Button>
              {watchedCost > 0 ? (
                <Typography.Text className="tabular-nums" strong data-testid="load-drawer-total">
                  {money(watchedCost, watchedCurrency)}
                </Typography.Text>
              ) : null}
            </Flex>
            <Flex align="center" gap={8} wrap>
              {draft.available ? (
                <Tooltip title={t("loadForm.save.draftLocalNote")}>
                  <Button data-testid="load-save-draft" disabled={isSaving} onClick={saveDraft}>
                    {t("loadForm.save.draft")}
                  </Button>
                </Tooltip>
              ) : null}
              <Button
                data-testid="load-save-primary"
                disabled={isSaving}
                loading={isSaving}
                onClick={() => {
                  intent.current = isDrawerReady ? "dispatch" : "next";
                  form.submit();
                }}
                type="primary"
              >
                {t("loadForm.save.create")}
              </Button>
            </Flex>
          </>
        }
        onClose={discard.onCancel}
        subtitle={
          draft.savedAt
            ? t("loadForm.draft.savedAt", { time: dayTime(draft.savedAt) })
            : t("loadForm.save.draftLocalNote")
        }
        testId="load-create-page"
        title={t("loadForm.createTitle")}
      >
        <Flex gap={16} vertical>{body}</Flex>
      </FormDrawerFrame>
    );
  }

  return (
    <div className="resource-list-page" data-testid="load-create-page">
      <PageHeader
        breadcrumb={[
          <Link key="loads" to={routes.resources.loads.list}>{t("navigation.items.loads")}</Link>,
          t("loadForm.createTitle"),
        ]}
        onBack={() => navigate(routes.resources.loads.list)}
        summary={draft.savedAt ? t("loadForm.draft.savedAt", { time: dayTime(draft.savedAt) }) : undefined}
        title={t("loadForm.createTitle")}
      />
      {body}
    </div>
  );
};
