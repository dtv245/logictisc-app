/** Tab "Cách chấm điểm": công thức xếp hạng xe, vai trò của AI và các giới hạn thời gian. */
import { Card, Col, Descriptions, Flex, Progress, Row, Table, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { SCORING_CRITERIA, SUGGESTION_LIFETIME_HOURS } from "@/constants/aiRules";
import type { AiSettings } from "@/types/ai/aiSettings.types";

export const AiScoringTab = ({ settings: { cooldownMinutes, maxAsks } }: { settings: AiSettings }) => {
  const { t } = useTranslation();
  const text = (key: string, values?: Record<string, unknown>) => t(`aiSettings.${key}`, values);

  return (
    <Row gutter={[16, 16]}>
      <Col xl={15} xs={24}>
        <Card className="ai-settings__card" title={text("scoring.title")}>
          <Table
            columns={[
              {
                key: "name",
                render: (_, { key }) => <TwoLineCell main={text(`scoring.${key}.name`)} sub={text(`scoring.${key}.unit`)} />,
                title: text("scoring.criterion"),
              },
              {
                key: "weight",
                render: (_, { weight }) => (
                  <Flex align="center" gap={8}>
                    <Typography.Text strong style={{ whiteSpace: "nowrap" }}>{weight}%</Typography.Text>
                    <Progress aria-hidden percent={weight} showInfo={false} size="small" />
                  </Flex>
                ),
                title: text("scoring.weight"),
                width: 170,
              },
              { key: "best", render: (_, { key }) => text(`scoring.${key}.best`), title: text("scoring.best") },
            ]}
            dataSource={[...SCORING_CRITERIA]}
            pagination={false}
            rowKey="key"
            scroll={{ x: 560 }}
          />
          <Typography.Paragraph className="ai-settings__note" type="secondary">{text("scoring.note")}</Typography.Paragraph>
        </Card>
      </Col>
      <Col xl={9} xs={24}>
        <Flex gap={16} vertical>
          <Card title={text("scoring.roleTitle")}>
            <Typography.Paragraph>{text("scoring.roleBody")}</Typography.Paragraph>
            <Typography.Paragraph className="ai-settings__note" type="secondary">{text("scoring.roleFailure")}</Typography.Paragraph>
          </Card>
          <Card title={text("limits.title")}>
            <Descriptions
              className="resource-detail-view"
              column={1}
              items={[
                { children: text("limits.minutes", { count: cooldownMinutes }), key: "cooldown", label: text("limits.cooldown") },
                { children: text("limits.asks", { count: maxAsks }), key: "asks", label: text("limits.maxAsks") },
                { children: text("limits.hours", { count: SUGGESTION_LIFETIME_HOURS }), key: "life", label: text("limits.lifetime") },
              ]}
              size="small"
            />
          </Card>
        </Flex>
      </Col>
    </Row>
  );
};
