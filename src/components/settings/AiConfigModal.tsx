/**
 * Modal Popup Cấu hình mô hình AI và API Key cho từng nhà cung cấp.
 * Hỗ trợ OpenAI, Google Gemini, Anthropic Claude, DeepSeek và Custom/Local LLM.
 */
import {
  CheckCircleOutlined,
  ReloadOutlined,
  RobotOutlined,
  SettingOutlined,
} from "@ant-design/icons";
import {
  Badge,
  Button,
  Modal,
  Popconfirm,
  Space,
  Tabs,
  Typography,
  message,
} from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { DEFAULT_AI_SETTINGS } from "@/constants/aiConfig.constants";
import type {
  AiProviderConfig,
  AiProviderId,
  AiSettings,
} from "@/types/ai-dispatch/aiConfig.types";
import {
  useAiSettings,
} from "@/hooks/ai-dispatch/aiConfigStorage";
import { AiProviderForm } from "@/components/settings/AiProviderForm";
import { AiAdvancedSettings } from "@/components/settings/AiAdvancedSettings";
import "./ai-dispatch.scss";
import { PROVIDER_ORDER } from "@/components/settings/aiProviderOrder";

export interface AiConfigModalProps {
  open: boolean;
  onClose: () => void;
}

export function AiConfigModal({ open, onClose }: AiConfigModalProps) {
  const { settings, updateSettings } = useAiSettings();

  return open ? (
    <AiConfigModalContent settings={settings} updateSettings={updateSettings} onClose={onClose} />
  ) : null;
}

function AiConfigModalContent({
  settings,
  updateSettings,
  onClose,
}: {
  settings: AiSettings;
  updateSettings: (settings: AiSettings) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [draftSettings, setDraftSettings] = useState<AiSettings>(settings);
  const [activeTab, setActiveTab] = useState<string>(settings.activeProvider);

  const handleProviderConfigChange = (
    providerId: AiProviderId,
    field: keyof AiProviderConfig,
    value: unknown
  ) => {
    setDraftSettings((prev) => {
      const currentProvider = prev.providers[providerId];
      return {
        ...prev,
        providers: {
          ...prev.providers,
          [providerId]: {
            ...currentProvider,
            [field]: value,
          },
        },
      };
    });
  };

  const handleSetActiveProvider = (providerId: AiProviderId) => {
    setDraftSettings((prev) => ({
      ...prev,
      activeProvider: providerId,
    }));
  };

  const handleSave = () => {
    updateSettings(draftSettings);
    message.success(t("aiDispatch.configSaved"));
    onClose();
  };

  const handleReset = () => {
    setDraftSettings(DEFAULT_AI_SETTINGS);
    message.info(t("aiDispatch.resetSuccess"));
  };

  const renderProviderForm = (providerId: AiProviderId) => {
    const config = draftSettings.providers[providerId];
    if (!config) return null;

    const isCurrentActive = draftSettings.activeProvider === providerId;
    const hasKey = config.apiKey.trim().length > 0;

    return (
      <AiProviderForm
        config={config}
        handleProviderConfigChange={handleProviderConfigChange}
        handleSetActiveProvider={handleSetActiveProvider}
        hasKey={hasKey}
        isCurrentActive={isCurrentActive}
        providerId={providerId}
      />
    );
  };

  const tabItems = [
    ...PROVIDER_ORDER.map((pid) => {
      const cfg = draftSettings.providers[pid];
      const isSelectedActive = draftSettings.activeProvider === pid;
      const isConfigured = pid === "custom" || (cfg && cfg.apiKey.trim().length > 0);

      return {
        key: pid,
        label: (
          <Space>
            <span>{cfg?.name.split(" ")[0]}</span>
            {isSelectedActive && (
              <Badge status="success" title={t("aiDispatch.activeBadge")} />
            )}
            {!isConfigured && (
              <Badge status="warning" title={t("aiDispatch.providerNotConfigured")} />
            )}
          </Space>
        ),
        children: renderProviderForm(pid),
      };
    }),
    {
      key: "advanced",
      label: (
        <Space>
          <SettingOutlined />
          <span>{t("aiDispatch.advancedSettings")}</span>
        </Space>
      ),
      children: (
        <AiAdvancedSettings
          draftSettings={draftSettings}
          handleSetActiveProvider={handleSetActiveProvider}
          setDraftSettings={setDraftSettings}
        />
      ),
    },
  ];

  return (
    <Modal
      open
      onCancel={onClose}
      destroyOnHidden
      className="ai-config-modal"
      title={
        <Space>
          <RobotOutlined style={{ color: "var(--color-primary, #0284c7)" }} />
          <span>{t("aiDispatch.configTitle")}</span>
        </Space>
      }
      width="min(calc(100vw - 24px), 760px)"
      style={{ maxWidth: "calc(100vw - 24px)", top: 20 }}
      footer={[
        <Popconfirm
          key="reset"
          title={t("aiDispatch.resetConfirm")}
          onConfirm={handleReset}
          okText={t("common.confirm")}
          cancelText={t("common.cancel")}
        >
          <Button icon={<ReloadOutlined />} danger>
            {t("aiDispatch.resetDefault")}
          </Button>
        </Popconfirm>,
        <Button key="cancel" onClick={onClose}>
          {t("common.cancel")}
        </Button>,
        <Button
          key="save"
          type="primary"
          icon={<CheckCircleOutlined />}
          onClick={handleSave}
          data-testid="btn-save-ai-config"
        >
          {t("aiDispatch.saveConfig")}
        </Button>,
      ]}
    >
      <div className="ai-config-modal-body">
        <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
          {t("aiDispatch.configSubtitle")}
        </Typography.Paragraph>

        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
          type="card"
          tabBarStyle={{ overflowX: "auto", flexWrap: "nowrap" }}
        />
      </div>
    </Modal>
  );
}
