/** Chọn dịch vụ AI cho công ty và nhập khóa API. Khóa chỉ đi lên máy chủ, không bao giờ được gửi lại. */
import { Alert, App, AutoComplete, Button, Flex, Form, Input, Radio, Space, Typography } from "antd";
import { PlugZap } from "lucide-react";
import { useTranslation } from "react-i18next";

import { CommandError } from "@/components/ui/CommandError";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import type { useAiProvider } from "@/hooks/ai/useAiProvider";
import { useSubmitError } from "@/hooks/forms/useSubmitError";
import type { AiProviderChoice, AiProviderName, AiProviderSettings } from "@/types/ai/aiProvider.types";

/** Trang của từng dịch vụ để tạo khóa. */
const KEY_PAGES: Readonly<Record<AiProviderName, { host: string; url: string }>> = {
  Gemini: { host: "aistudio.google.com", url: "https://aistudio.google.com/apikey" },
  Groq: { host: "console.groq.com", url: "https://console.groq.com/keys" },
};
const CHECK_TONES = {
  KEY_REJECTED: "error",
  MODEL_NOT_FOUND: "warning",
  OK: "success",
  QUOTA_EXCEEDED: "warning",
  REQUEST_REJECTED: "error",
  UNAVAILABLE: "warning",
} as const;

interface FormValues {
  apiKey?: string;
  choice: AiProviderChoice;
  model?: string;
}

interface AiProviderFormProps extends Pick<ReturnType<typeof useAiProvider>, "check" | "remove" | "save"> {
  settings: AiProviderSettings;
}

const isSame = (left?: string, right?: string) => (left?.trim() ?? "") === (right?.trim() ?? "");

export const AiProviderForm = ({ check, remove, save, settings }: AiProviderFormProps) => {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm<FormValues>();
  const submitError = useSubmitError(form, { codeFields: { AI_API_KEY_REQUIRED: "apiKey" } });
  const text = (key: string, values?: Record<string, unknown>) => t(`aiSettings.provider.${key}`, values);
  const nameOf = (name: string) => t(`aiSettings.provider.names.${name}`, { defaultValue: name });

  const saved = settings.providers.find(({ name }) => name === settings.choice);
  const initial: FormValues = { choice: settings.choice, model: saved?.model };
  const apiKey = Form.useWatch("apiKey", form);
  const model = Form.useWatch("model", form);
  const choice = Form.useWatch("choice", form) ?? settings.choice;
  const provider = settings.providers.find(({ name }) => name === choice);
  const isBusy = save.isLoading || remove.isLoading;

  const asked = check.variables;
  const isAboutThis = Boolean(provider) && asked?.name === provider?.name;
  const checked = isAboutThis ? check.data : undefined;
  // Đổi khóa hay mô hình rồi thì kết quả cũ không còn đúng nữa, chỉ giữ danh sách mô hình.
  const isCurrent = isAboutThis && isSame(asked?.apiKey, apiKey) && isSame(asked?.model, model);
  const isSaved = settings.choice === choice && !apiKey?.trim() && isSame(saved?.model, model);

  const choose = (next: AiProviderChoice) => {
    submitError.clear();
    form.setFieldsValue({ apiKey: undefined, model: settings.providers.find(({ name }) => name === next)?.model });
  };
  const runCheck = async () => {
    if (!provider) return;
    try {
      await form.validateFields(["apiKey", "model"]);
    } catch {
      return; // Lỗi đã hiện dưới ô.
    }
    check.mutate({ apiKey, model, name: provider.name });
  };
  const submit = async (values: FormValues) => {
    submitError.clear();
    try {
      await save.mutateAsync(provider ? values : { choice: values.choice });
    } catch (error) {
      submitError.fail(error);
      return;
    }
    void message.success(text("saved"));
    form.setFieldValue("apiKey", undefined);
    // Khóa sai thì đề xuất xe vẫn chạy theo công thức, không báo lỗi; nên kiểm tra luôn để người dùng biết ngay.
    if (provider) check.mutate({ model: values.model, name: provider.name });
  };
  const removeKey = async (name: AiProviderName) => {
    const left = await remove.mutateAsync(name);
    check.reset();
    form.setFieldsValue({ apiKey: undefined, choice: left.choice, model: undefined });
    void message.success(text("keyRemoved"));
  };

  const choices: { help: string; value: AiProviderChoice }[] = [
    {
      help: settings.server
        ? text("serverUsing", { model: settings.server.model, name: nameOf(settings.server.name) })
        : text("serverNone"),
      value: "Server",
    },
    ...settings.providers.map(({ keyLast4, name }) => ({
      help: keyLast4 ? text("keySaved", { last4: keyLast4 }) : text("ownKey"),
      value: name,
    })),
    { help: text("noneHelp"), value: "None" },
  ];

  return (
    <Form
      disabled={isBusy}
      form={form}
      initialValues={initial}
      layout="vertical"
      onFinish={(values) => void submit(values)}
      requiredMark={false}
    >
      {submitError.message ? <Form.Item><Alert message={submitError.message} showIcon type="error" /></Form.Item> : null}
      <Form.Item label={text("choice")} name="choice">
        <Radio.Group onChange={({ target }) => choose(target.value as AiProviderChoice)}>
          <Space direction="vertical">
            {choices.map(({ help, value }) => (
              <Radio key={value} value={value}>
                <Flex vertical>{nameOf(value)}<Typography.Text type="secondary">{help}</Typography.Text></Flex>
              </Radio>
            ))}
          </Space>
        </Radio.Group>
      </Form.Item>

      {provider && !settings.canStoreKeys ? (
        <Form.Item>
          <Alert description={text("noStorageHelp")} message={text("noStorage")} showIcon type="warning" />
        </Form.Item>
      ) : null}
      {provider ? (
        <>
          <Form.Item
            extra={
              <>
                {text(provider.keyLast4 ? "keyKept" : "keySafe", { last4: provider.keyLast4 })}{" "}
                {text("keyWhere")}{" "}
                <Typography.Link href={KEY_PAGES[provider.name].url} rel="noreferrer" target="_blank">
                  {KEY_PAGES[provider.name].host}
                </Typography.Link>
              </>
            }
            label={text("apiKey")}
            name="apiKey"
            rules={[
              { message: text("keyRequired", { name: nameOf(provider.name) }), required: !provider.keyLast4, whitespace: true },
              { message: text("keyInvalid"), pattern: /^\s*\S{20,500}\s*$/u },
            ]}
          >
            <Input.Password autoComplete="new-password" disabled={isBusy || !settings.canStoreKeys} placeholder={text("keyPlaceholder")} />
          </Form.Item>
          <Form.Item
            extra={text(checked ? "modelPick" : "modelHelp", { model: provider.defaultModel })}
            label={text("model")}
            name="model"
            rules={[{ message: text("modelInvalid"), pattern: /^\s*[\w.-]+(?:\/[\w.-]+)*\s*$/u }, { max: 100 }]}
          >
            <AutoComplete
              allowClear
              filterOption={(typed, option) => String(option?.value).includes(typed.trim())}
              options={checked?.models.map((value) => ({ value }))}
              placeholder={provider.defaultModel}
            />
          </Form.Item>
          {isCurrent && check.error instanceof Error ? <Form.Item><CommandError error={check.error} /></Form.Item> : null}
          {isCurrent && checked ? (
            <Form.Item>
              <Alert
                message={text(`check.${checked.status}`, { model: model?.trim() || provider.defaultModel, name: nameOf(provider.name) })}
                description={checked.status === "OK" && !isSaved ? text("check.notSaved") : undefined}
                showIcon
                type={CHECK_TONES[checked.status]}
              />
            </Form.Item>
          ) : null}
        </>
      ) : null}

      <Flex gap={8} wrap>
        <Button disabled={isSaved || (Boolean(provider) && !settings.canStoreKeys)} htmlType="submit" loading={save.isLoading} type="primary">
          {text("save")}
        </Button>
        {provider ? (
          <Button
            disabled={isBusy || !(apiKey?.trim() || provider.keyLast4)}
            icon={<PlugZap aria-hidden />}
            loading={check.isLoading}
            onClick={() => void runCheck()}
          >
            {text("check.run")}
          </Button>
        ) : null}
        {provider?.keyLast4 ? (
          <ConfirmActionModal
            buttonType="text"
            confirmLabel={text("removeKey")}
            danger
            description={text(settings.choice === provider.name ? "removeInUse" : "removeIdle", { name: nameOf(provider.name) })}
            disabled={isBusy}
            onConfirm={() => removeKey(provider.name)}
            title={text("removeTitle", { name: nameOf(provider.name) })}
            triggerAriaLabel={text("removeLabel", { name: nameOf(provider.name) })}
            triggerLabel={text("removeKey")}
          />
        ) : null}
      </Flex>
    </Form>
  );
};
