import { Card, Descriptions, Flex, List, Switch, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import type { LarkRun } from "@/hooks/lark/useLarkSettings";
import type { LarkSettings } from "@/types/lark/larkSettings.types";

interface LarkSignInCardProps {
  isBusy: boolean;
  run: LarkRun;
  signIn: LarkSettings["signIn"];
}

/** Đăng nhập bằng Lark: đang nối với ứng dụng nào và có tự đăng nhập hay không. */
export const LarkSignInCard = ({ isBusy, run, signIn }: LarkSignInCardProps) => {
  const { t } = useTranslation();
  const text = (key: string, values?: Record<string, unknown>) => t(`larkSettings.signIn.${key}`, values);

  return (
    <Card
      className="lark-settings__card"
      extra={<StatusTag label={text(signIn.isEnabled ? "on" : "off")} tone={signIn.isEnabled ? "success" : "neutral"} />}
      title={text("title")}
    >
      <Flex gap={16} vertical>
        <Descriptions
          className="resource-detail-view"
          column={1}
          items={[
            { children: text("appValue", { id: signIn.maskedAppId, name: signIn.appName }), key: "app", label: text("app") },
            { children: signIn.callbackUrl, key: "callback", label: text("callback") },
            { children: text("whoValue"), key: "who", label: text("who") },
          ]}
          size="small"
        />
        <List className="related-list settings-list">
          <List.Item>
            <TwoLineCell main={text("automatic")} sub={text("automaticHelp")} />
            <Switch
              aria-label={text("automatic")}
              checked={signIn.isAutomatic}
              disabled={isBusy || !signIn.isEnabled}
              onChange={(enabled) => void run((source) => source.setAutomaticSignIn(enabled))}
            />
          </List.Item>
        </List>
        <Typography.Text type="secondary">{text("secret")}</Typography.Text>
      </Flex>
    </Card>
  );
};
