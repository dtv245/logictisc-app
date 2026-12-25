import { Card, Col, Form, InputNumber, Radio, Row, Slider, Space } from "antd";
import { useTranslation } from "react-i18next";
import type { Dispatch, SetStateAction } from "react";

import type { AiProviderId, AiSettings } from "@/types/ai-dispatch/aiConfig.types";
import { PROVIDER_ORDER } from "@/components/settings/aiProviderOrder";

interface AiAdvancedSettingsProps {
  draftSettings: AiSettings;
  handleSetActiveProvider: (providerId: AiProviderId) => void;
  setDraftSettings: Dispatch<SetStateAction<AiSettings>>;
}

/** Tham số chung cho mọi nhà cung cấp. */
export const AiAdvancedSettings = ({
  draftSettings,
  handleSetActiveProvider,
  setDraftSettings,
}: AiAdvancedSettingsProps) => {
  const { t } = useTranslation();

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      <Card size="small" title={t("aiDispatch.advancedSettings")}>
        <Row gutter={[24, 16]}>
          <Col xs={24} md={12}>
            <Form.Item
              label={t("aiDispatch.temperature")}
              help={t("aiDispatch.temperatureHelp")}
            >
              <Row gutter={12} align="middle">
                <Col span={16}>
                  <Slider
                    min={0.0}
                    max={1.0}
                    step={0.05}
                    value={draftSettings.temperature}
                    onChange={(val) =>
                      setDraftSettings((prev) => ({ ...prev, temperature: val }))
                    }
                  />
                </Col>
                <Col span={8}>
                  <InputNumber
                    min={0.0}
                    max={1.0}
                    step={0.05}
                    value={draftSettings.temperature}
                    onChange={(val) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        temperature: typeof val === "number" ? val : 0.2,
                      }))
                    }
                    style={{ width: "100%" }}
                  />
                </Col>
              </Row>
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item label={t("aiDispatch.maxTokens")}>
              <InputNumber
                min={256}
                max={16384}
                step={256}
                value={draftSettings.maxTokens}
                onChange={(val) =>
                  setDraftSettings((prev) => ({
                    ...prev,
                    maxTokens: typeof val === "number" ? val : 4096,
                  }))
                }
                style={{ width: "100%" }}
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item label={t("aiDispatch.timeoutSeconds")}>
              <InputNumber
                min={5}
                max={120}
                value={draftSettings.timeoutSeconds}
                onChange={(val) =>
                  setDraftSettings((prev) => ({
                    ...prev,
                    timeoutSeconds: typeof val === "number" ? val : 30,
                  }))
                }
                style={{ width: "100%" }}
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item label={t("aiDispatch.activeProvider")}>
              <Radio.Group
                value={draftSettings.activeProvider}
                onChange={(e) => handleSetActiveProvider(e.target.value)}
              >
                <Space direction="vertical">
                  {PROVIDER_ORDER.map((pid) => (
                    <Radio key={pid} value={pid}>
                      {draftSettings.providers[pid]?.name}
                    </Radio>
                  ))}
                </Space>
              </Radio.Group>
            </Form.Item>
          </Col>
        </Row>
      </Card>
    </Space>
  );
};
