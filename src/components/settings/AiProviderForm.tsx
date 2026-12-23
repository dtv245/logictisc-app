import {
  ApiOutlined,
  CheckCircleOutlined,
  KeyOutlined,
  RobotOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Button,
  Col,
  Form,
  Input,
  Row,
  Select,
  Space,
  Tag,
  Typography,
} from "antd";
import { useTranslation } from "react-i18next";

import type {
  AiProviderConfig,
  AiProviderId,
} from "@/types/ai-dispatch/aiConfig.types";

interface AiProviderFormProps {
  config: AiProviderConfig;
  handleProviderConfigChange: (providerId: AiProviderId, field: keyof AiProviderConfig, value: unknown) => void;
  handleSetActiveProvider: (providerId: AiProviderId) => void;
  hasKey: boolean;
  isCurrentActive: boolean;
  providerId: AiProviderId;
}

/** Khóa API, model và địa chỉ của một nhà cung cấp AI. */
export const AiProviderForm = ({
  config,
  handleProviderConfigChange,
  handleSetActiveProvider,
  hasKey,
  isCurrentActive,
  providerId,
}: AiProviderFormProps) => {
  const { t } = useTranslation();

  return (
    <Space direction="vertical" size="middle" style={{ width: "100%" }}>
      {/* Banner trạng thái của provider */}
      <div
        className="ai-config-provider-banner"
        style={{
          background: isCurrentActive ? "#f6ffed" : "#fafafa",
          border: `1px solid ${isCurrentActive ? "#b7eb8f" : "#f0f0f0"}`,
        }}
      >
        <Space align="start">
          <RobotOutlined style={{ fontSize: 20, color: isCurrentActive ? "#15803d" : "#64748b", marginTop: 2 }} />
          <div>
            <Typography.Text strong style={{ fontSize: 16 }}>
              {config.name}
            </Typography.Text>
            <div style={{ marginTop: 2, display: "flex", flexWrap: "wrap", gap: 4 }}>
              {isCurrentActive ? (
                <Tag color="success" icon={<CheckCircleOutlined />}>
                  {t("aiDispatch.activeBadge")}
                </Tag>
              ) : (
                <Tag color="default">{t("aiDispatch.provider")}</Tag>
              )}
              {providerId !== "custom" && (
                hasKey ? (
                  <Tag
                    style={{
                      background: "#f0f9ff",
                      borderColor: "#bae6fd",
                      color: "#0369a1",
                    }}
                  >
                    {t("aiDispatch.providerConfigured")}
                  </Tag>
                ) : (
                  <Tag
                    style={{
                      background: "#fffbeb",
                      borderColor: "#fde68a",
                      color: "#b45309",
                    }}
                  >
                    {t("aiDispatch.providerNotConfigured")}
                  </Tag>
                )
              )}
            </div>
          </div>
        </Space>

        <Button
          type={isCurrentActive ? "primary" : "default"}
          size="small"
          onClick={() => handleSetActiveProvider(providerId)}
          disabled={isCurrentActive}
          className="ai-config-provider-banner__btn"
        >
          {isCurrentActive ? t("aiDispatch.activeBadge") : t("aiDispatch.setActiveAsDefault")}
        </Button>
      </div>

      {/* Form nhập thông số */}
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Form.Item
            label={
              <Space>
                <KeyOutlined />
                <span>{t("aiDispatch.apiKey")}</span>
              </Space>
            }
            required={providerId !== "custom"}
            help={
              providerId === "custom"
                ? t("aiDispatch.customProviderApiKeyHelp")
                : undefined
            }
          >
            <Input.Password
              placeholder={
                providerId === "openai"
                  ? "sk-proj-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  : providerId === "gemini"
                  ? "AIzasyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  : providerId === "claude"
                  ? "sk-ant-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  : providerId === "deepseek"
                  ? "sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  : t("aiDispatch.apiKeyOptionalPlaceholder")
              }
              value={config.apiKey}
              onChange={(e) =>
                handleProviderConfigChange(providerId, "apiKey", e.target.value)
              }
              autoComplete="off"
              data-testid={`input-api-key-${providerId}`}
            />
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item
            label={
              <Space>
                <RobotOutlined />
                <span>{t("aiDispatch.modelName")}</span>
              </Space>
            }
            required
          >
            <Select
              value={config.model}
              onChange={(val) => handleProviderConfigChange(providerId, "model", val)}
              options={config.availableModels.map((m) => ({
                value: m,
                label: m,
              }))}
              style={{ width: "100%" }}
              data-testid={`select-model-${providerId}`}
            />
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item
            label={
              <Space>
                <ApiOutlined />
                <span>{t("aiDispatch.baseUrl")}</span>
              </Space>
            }
            required
          >
            <Input
              value={config.baseUrl}
              onChange={(e) =>
                handleProviderConfigChange(providerId, "baseUrl", e.target.value)
              }
              placeholder="https://api.openai.com/v1"
              data-testid={`input-base-url-${providerId}`}
            />
          </Form.Item>
        </Col>
      </Row>

      {/* Nút Test Connection & Kết quả */}
      <div className="ai-config-test-row">
        <Button
          icon={<ApiOutlined />}
          disabled
          data-testid={`btn-test-connection-${providerId}`}
          className="ai-config-test-btn"
        >
          {t("aiDispatch.testConnection")}
        </Button>
      </div>
      <Alert
        type="warning"
        showIcon
        message={t("aiDispatch.connectionCheckUnavailable")}
        className="ai-config-test-alert"
      />
    </Space>
  );
};
