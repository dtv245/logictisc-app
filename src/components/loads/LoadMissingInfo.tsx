/** Mục "Còn thiếu thông tin" của một đơn: hỏi đúng chỗ thiếu, nhập tại chỗ. */
import { PhoneOutlined, RobotOutlined } from "@ant-design/icons";
import { App, Button, DatePicker, Flex, Form, Input, Popover, Typography, theme, type ButtonProps, type FormInstance } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

import { NumberInput } from "@/components/forms/NumberInput";
import { useCanEditLoad } from "@/components/loads/useCanEditLoad";
import { LinkButton } from "@/components/ui/LinkButton";
import { StatusTag } from "@/components/ui/StatusTag";
import { routes } from "@/constants/routes";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useLoadCustomer } from "@/hooks/loads/useLoadCustomer";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { LoadMissingInfoState } from "@/hooks/loads/useLoadMissingInfo";
import { translateOptional } from "@/locales";
import type { AiGap } from "@/types/ai/ai.types";
import type { ApiError } from "@/types/api.types";
import type { Load } from "@/types/loads/load.types";
import { telHref } from "@/utils/formatters/phone";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { applyBackendFieldErrors, type FieldErrorFormTarget } from "@/utils/forms/backendFieldErrors";
import { DATE_TIME_DISPLAY_FORMAT, isoDateFieldProps } from "@/utils/forms/dateField";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { isDeliveryAfterPickup } from "@/utils/loads/loadSchedule";
import type { LoadInfoField, MissingInfoCard } from "@/utils/loads/loadMissingInfo";
import { drawerLocationState } from "@/utils/router/backgroundLocation";

const REASON_MAX = 1000;
const NUMBER_UNITS = { distanceKm: "km", volumeM3: "m³", weightKg: "kg" } as const;
const MISSING_FIELD_MAP = { distance: "distanceKm", volumeCuft: "volumeM3", weightLbs: "weightKg" } as const;

const InfoField = ({ field, label, load }: { field: LoadInfoField; label: string; load: Load }) => {
  const { t } = useTranslation();
  if (field === "requestedPickupDate" || field === "requestedDeliveryDate") {
    return (
      <Form.Item
        name={field}
        rules={[
          ({ getFieldValue }) => ({
            validator: async (_, value) => {
              if (field !== "requestedDeliveryDate" || !value) return;
              if (!isDeliveryAfterPickup(getFieldValue("requestedPickupDate") ?? load.requestedPickupDate, value)) {
                throw new Error(t("loadList.missing.deliveryBeforePickup"));
              }
            },
          }),
        ]}
        {...isoDateFieldProps}
      >
        <DatePicker
          aria-label={t(`loadList.missing.fields.${field}`)}
          format={DATE_TIME_DISPLAY_FORMAT}
          placeholder={t(`loadList.missing.fields.${field}`)}
          showTime={{ format: "HH:mm" }}
          style={{ width: "100%" }}
        />
      </Form.Item>
    );
  }
  return (
    <Form.Item
      name={field}
      rules={[{ type: "number", min: 0.001, message: t("loadList.missing.positive") }]}
    >
      <NumberInput aria-label={label} placeholder={t(`loadList.missing.fields.${field}`)} unit={NUMBER_UNITS[field]} />
    </Form.Item>
  );
};

/** Bỏ qua một mục nhắc: backend buộc ghi lý do. */
const DismissButton = ({ children, disabled, onDismiss, size }: {
  children: ReactNode;
  disabled: boolean;
  onDismiss: (reason: string) => Promise<void>;
  size?: ButtonProps["size"];
}) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const [form] = Form.useForm<{ reason: string }>();
  return (
    <Popover
      content={
        <Form form={form} layout="vertical" onFinish={({ reason }) => void guard(() => onDismiss(reason.trim()))} onKeyDown={preventEnterSubmit} style={{ width: 260 }}>
          <Form.Item
            label={t("loadList.missing.reason")}
            name="reason"
            rules={[{ required: true, whitespace: true, message: t("loadList.missing.reasonRequired") }, { max: REASON_MAX }]}
          >
            <Input.TextArea autoFocus maxLength={REASON_MAX} rows={2} />
          </Form.Item>
          <Button block disabled={disabled} htmlType="submit" type="primary">
            {t("loadList.missing.confirmSkip")}
          </Button>
        </Form>
      }
      destroyOnHidden
      placement="bottomRight"
      trigger="click"
    >
      <Button disabled={disabled} size={size}>{children}</Button>
    </Popover>
  );
};

interface LoadMissingInfoProps {
  form: FormInstance;
  info: LoadMissingInfoState;
  load: Load;
}

export const LoadMissingInfo = ({ form, info, load }: LoadMissingInfoProps) => {
  const { i18n, t } = useTranslation();
  const location = useLocation();
  const { message } = App.useApp();
  const guard = useSubmitGuard();
  const { type } = useLoadFormat();
  const { token } = theme.useToken();
  const canEdit = useCanEditLoad();
  // Người liên hệ của khách, để gọi khi hỏi mãi chưa có trả lời.
  const contact = useLoadCustomer(load);
  if (info.cards.length === 0) return null;
  const canType = canEdit && info.canSaveInline;

  const run = async (action: Promise<unknown>) => {
    try {
      await action;
      message.success(t("loadList.missing.recorded"));
    } catch (error) {
      message.error(apiErrorText(error, t, t("loadList.missing.failed")));
    }
  };
  const questionOf = ({ gap, key }: MissingInfoCard) =>
    translateOptional(i18n, (name) => t(name), `loadList.missing.questions.${gap?.ruleCode ?? key}`, gap?.question ?? key);

  const formLink = canEdit ? (
    <LinkButton
      size="small"
      state={drawerLocationState(location)}
      to={routes.resources.loads.edit.replace(":id", encodeURIComponent(load.id))}
    >
      {t("loadList.missing.openForm")}
    </LinkButton>
  ) : null;
  const actionsOf = (card: MissingInfoCard, gap: AiGap) => {
    if (gap.ruleCode === "NOTE_CONFLICT" && gap.proposedValue) {
      return (
        <Flex gap={8} wrap>
          <Button disabled={info.isBusy} onClick={() => void run(info.confirmProposed(gap.id))} size="small">
            {t("loadList.missing.changeTo", { value: type({ ...load, type: gap.proposedValue }) })}
          </Button>
          <DismissButton disabled={info.isBusy} onDismiss={(reason) => run(info.dismiss(gap.id, reason))} size="small">
            {t("loadList.missing.keep", { value: type(load) })}
          </DismissButton>
        </Flex>
      );
    }
    if (card.fields.length > 0 && canType) return null;
    return formLink;
  };

  const needsCall = info.cards.find(({ gap }) => gap?.status === "NEEDS_HUMAN")?.gap;

  return (
    <section aria-labelledby="load-missing-info">
      <Typography.Title id="load-missing-info" level={5} style={{ fontSize: 14, margin: "0 0 12px" }}>
        {t("loadList.missing.title", { count: info.cards.length })}
      </Typography.Title>
      <Form
        disabled={info.isBusy}
        form={form}
        onFinish={(values) =>
          void guard(() =>
            info.save(values).then(
              () => form.resetFields(),
              (error: unknown) => {
                applyBackendFieldErrors(
                  form as unknown as FieldErrorFormTarget,
                  (error as ApiError | undefined)?.errors ?? {},
                  MISSING_FIELD_MAP,
                );
              },
            ),
          )
        }
        onKeyDown={preventEnterSubmit}
        scrollToFirstError
        validateTrigger="onBlur"
      >
        <Flex gap={12} vertical>
          {info.cards.map((card) => {
            const { fields, gap, isBlocking, key } = card;
            const isSuggestion = Boolean(gap?.proposedValue);
            const question = questionOf(card);
            const canSkip = gap && !isBlocking && !isSuggestion;
            return (
              <div
                className="missing-info-card"
                key={key}
                style={isSuggestion ? { background: token.purple1, borderColor: token.purple3 } : undefined}
              >
                <Flex align="flex-start" gap={8} justify="space-between">
                  <Typography.Text strong>
                    {isSuggestion ? <RobotOutlined aria-hidden style={{ marginInlineEnd: 4 }} /> : null}
                    {question}
                  </Typography.Text>
                  <StatusTag
                    label={t(isBlocking ? "loadList.missing.blocking" : "loadList.missing.reminder")}
                    tone={isBlocking ? "error" : "warning"}
                  />
                </Flex>
                <Flex align="flex-start" gap={8}>
                  {canType && fields.length > 0 ? (
                    <Flex flex={1} gap={8} vertical>
                      {fields.map((field) => <InfoField field={field} key={field} label={question} load={load} />)}
                    </Flex>
                  ) : null}
                  {gap ? actionsOf(card, gap) : canType ? null : formLink}
                  {canSkip ? (
                    <DismissButton disabled={info.isBusy} onDismiss={(reason) => run(info.dismiss(gap.id, reason))}>
                      {t("loadList.missing.skip")}
                    </DismissButton>
                  ) : null}
                </Flex>
              </div>
            );
          })}
          {needsCall && contact.phone ? (
            <Flex align="center" gap={12} justify="space-between">
              <Typography.Text type="secondary">
                {t("loadList.missing.callCustomer", {
                  count: needsCall.askCount,
                  contact: [contact.contactName, contact.phone].filter(Boolean).join(", "),
                })}
              </Typography.Text>
              <Button href={telHref(contact.phone)} icon={<PhoneOutlined />}>{t("loadList.missing.call")}</Button>
            </Flex>
          ) : null}
        </Flex>
      </Form>
    </section>
  );
};
