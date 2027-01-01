/** Tab "Bật tắt và quyền": AI đang chạy ở đâu, ai được dùng, gửi gì ra ngoài. Chỉ đổi được dịch vụ AI bên ngoài. */
import { Card, Col, List, Row, Switch, Table, Typography } from "antd";
import { CircleCheck, CircleX, Lock } from "lucide-react";
import { useTranslation } from "react-i18next";

import { AiProviderCard } from "@/components/settings/AiProviderCard";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { NEVER_SENT_TO_PROVIDER, SENT_TO_PROVIDER } from "@/constants/aiRules";
import type { useAiProvider } from "@/hooks/ai/useAiProvider";
import type { JwtRole } from "@/providers/access-control-provider/jwtRoles";
import { rolesCan } from "@/providers/access-control-provider/roleMatrix";
import type { AiSettings } from "@/types/ai/aiSettings.types";

interface SwitchRow {
  /** Mặc định của máy chủ, khi khác thì công ty đang có cài đặt riêng. */
  fallback?: boolean;
  isLocked?: boolean;
  isOn: boolean;
  key: string;
}

const accessOf = (role: string) => {
  if (rolesCan([role], "settings", "AI_SETTINGS_VIEW")) return "full";
  return rolesCan([role], "ai-dispatch", "AI_DISPATCH_APPROVE") ? "use" : "none";
};

/** Người có nhiều quyền đứng trước. */
const ROLES = ["ADMIN", "DISPATCHER", "ACCOUNTANT", "PAYROLL", "PAYROLL_MANAGER", "DRIVER"] as const satisfies readonly JwtRole[];
const ACCESS_TONES = { full: "success", none: "neutral", use: "success" } as const;

interface AiGeneralTabProps {
  provider: ReturnType<typeof useAiProvider>;
  settings: AiSettings;
}

export const AiGeneralTab = ({ provider, settings }: AiGeneralTabProps) => {
  const { t } = useTranslation();
  const text = (key: string, values?: Record<string, unknown>) => t(`aiSettings.${key}`, values);
  const { defaults, dispatchEnabled, gapEnabled, isAutonomousLocked } = settings;

  const switches = (rows: readonly SwitchRow[]) => (
    <List
      className="related-list settings-list"
      dataSource={[...rows]}
      renderItem={({ fallback, isLocked, isOn, key }) => (
        <List.Item>
          <TwoLineCell
            main={<>{text(`features.${key}.name`)} {isLocked ? <Lock aria-hidden /> : null}</>}
            sub={
              fallback === undefined || fallback === isOn
                ? text(`features.${key}.where`)
                : `${text(`features.${key}.where`)}. ${text(fallback ? "ownOff" : "ownOn")}`
            }
          />
          <Switch
            aria-label={text(`features.${key}.name`)}
            checked={isOn}
            checkedChildren={text("on")}
            disabled
            unCheckedChildren={text("off")}
          />
        </List.Item>
      )}
      rowKey="key"
    />
  );

  return (
    <Row gutter={[16, 16]}>
      <Col xl={12} xs={24}>
        <Card className="ai-settings__card" title={text("features.title")}>
          {switches([
            { fallback: defaults.gapEnabled, isOn: gapEnabled, key: "gap" },
            { fallback: defaults.dispatchEnabled, isOn: dispatchEnabled, key: "dispatch" },
            { isLocked: isAutonomousLocked, isOn: !isAutonomousLocked, key: "autonomous" },
          ])}
        </Card>
      </Col>
      <Col xl={12} xs={24}>
        <Card className="ai-settings__card" title={text("roles.title")}>
          <Table
            columns={[
              { dataIndex: "role", key: "role", render: (role: string) => text(`roles.${role}`), title: text("roles.role") },
              {
                key: "access",
                render: (_, { role }) => {
                  const access = accessOf(role);
                  return <StatusTag label={text(`roles.access.${access}`)} tone={ACCESS_TONES[access]} />;
                },
                title: text("roles.right"),
              },
            ]}
            dataSource={ROLES.map((role) => ({ role }))}
            pagination={false}
            rowKey="role"
            size="small"
          />
        </Card>
      </Col>
      <Col xl={12} xs={24}>
        <AiProviderCard inUse={settings} provider={provider} />
      </Col>
      <Col xl={12} xs={24}>
        <Card className="ai-settings__card" title={text("data.title")}>
          <Row gutter={[24, 16]}>
            <Col md={12} xs={24}>
              <Typography.Text strong>{text("data.sent")}</Typography.Text>
              <ul className="ai-settings__marks">
                {SENT_TO_PROVIDER.map((key) => (
                  <li key={key}><CircleCheck aria-hidden className="ai-settings__yes" /><span>{text(`data.items.${key}`)}</span></li>
                ))}
              </ul>
            </Col>
            <Col md={12} xs={24}>
              <Typography.Text strong>{text("data.never")}</Typography.Text>
              <ul className="ai-settings__marks">
                {NEVER_SENT_TO_PROVIDER.map((key) => (
                  <li key={key}><CircleX aria-hidden className="ai-settings__no" /><span>{text(`data.items.${key}`)}</span></li>
                ))}
              </ul>
            </Col>
          </Row>
          <Typography.Paragraph className="ai-settings__note" type="secondary">{text("data.notesWarning")}</Typography.Paragraph>
        </Card>
      </Col>
    </Row>
  );
};
