import { SendOutlined } from "@ant-design/icons";
import { Button, Card, Checkbox, Flex, Space, Switch, Table, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { SeverityIcon } from "@/components/ui/SeverityIcon";
import { larkBotKindIcon } from "@/config/larkBotKinds";
import { NOTIFICATION_KINDS, NOTIFICATION_SEVERITY_TONES } from "@/config/notificationKinds";
import type { LarkRun } from "@/hooks/lark/useLarkSettings";
import type { LarkBotChannel, LarkBotKind, LarkBotRule, LarkSettings } from "@/types/lark/larkSettings.types";

interface LarkBotCardProps {
  bot: LarkSettings["bot"];
  isBusy: boolean;
  run: LarkRun;
}

/** Bot gửi loại thông báo nào vào nhóm, loại nào gửi riêng. */
export const LarkBotCard = ({ bot, isBusy, run }: LarkBotCardProps) => {
  const { t } = useTranslation();
  const text = (key: string, values?: Record<string, unknown>) => t(`larkSettings.bot.${key}`, values);
  const nameOf = (kind: LarkBotKind) =>
    t(kind in NOTIFICATION_KINDS ? `notifications.center.kinds.${kind}` : `larkSettings.bot.kinds.${kind}`);

  const channelColumn = (channel: LarkBotChannel) => ({
    align: "center" as const,
    key: channel,
    render: (_: unknown, { isGroupLocked, kind, toGroup, toPerson }: LarkBotRule) => {
      const isLocked = channel === "group" && Boolean(isGroupLocked);
      return (
        <Checkbox
          aria-label={text(`${channel}Label`, { kind: nameOf(kind) })}
          checked={!isLocked && (channel === "group" ? toGroup : toPerson)}
          disabled={isBusy || isLocked || !bot.isEnabled}
          onChange={({ target }) => void run((source) => source.setRule(kind, channel, target.checked))}
        />
      );
    },
    title: text(channel),
    width: 64,
  });

  return (
    <Card
      className="lark-settings__card--table"
      extra={
        <Space>
          <Typography.Text type="secondary">{bot.groupName ?? text("noGroup")}</Typography.Text>
          <Switch
            aria-label={text("enable")}
            checked={bot.isEnabled}
            disabled={isBusy}
            onChange={(enabled) => void run((source) => source.setBotEnabled(enabled))}
          />
        </Space>
      }
      title={text("title")}
    >
      <Table<LarkBotRule>
        columns={[
          {
            key: "kind",
            render: (_, { kind, severity }) => (
              <Flex align="center" gap={10}>
                <SeverityIcon icon={larkBotKindIcon(kind)} size={26} tone={NOTIFICATION_SEVERITY_TONES[severity]} />
                {nameOf(kind)}
              </Flex>
            ),
            title: text("kind"),
          },
          {
            key: "severity",
            render: (_, { severity }) => (
              <StatusTag label={t(`notifications.center.severities.${severity}`)} tone={NOTIFICATION_SEVERITY_TONES[severity]} />
            ),
            title: text("severity"),
          },
          channelColumn("group"),
          channelColumn("person"),
        ]}
        dataSource={[...bot.rules]}
        pagination={false}
        rowKey="kind"
        size="small"
      />
      <Flex align="flex-start" className="lark-settings__foot" gap={12} vertical>
        <Typography.Text type="secondary">{text("privacy")}</Typography.Text>
        <Button
          disabled={isBusy || !bot.isEnabled}
          icon={<SendOutlined aria-hidden />}
          onClick={() => void run((source) => source.sendTest(), text("testDone"))}
        >
          {text("test")}
        </Button>
      </Flex>
    </Card>
  );
};
