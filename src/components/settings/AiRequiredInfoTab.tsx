/** Tab "Thông tin bắt buộc": mục nào chặn xếp xe, mục nào chỉ nhắc. */
import { Card, Col, Divider, Flex, Row, Table, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { ORDER_CHECKS } from "@/constants/aiRules";
import type { AiGapSeverity } from "@/types/ai/ai.types";

export const AiRequiredInfoTab = () => {
  const { t } = useTranslation();
  const text = (key: string) => t(`aiSettings.checks.${key}`);
  const severityTag = (severity: AiGapSeverity) => (
    <StatusTag label={text(`${severity}.name`)} tone={severity === "BLOCKING" ? "error" : "warning"} />
  );

  return (
    <Row gutter={[16, 16]}>
      <Col xl={15} xs={24}>
        <Card className="ai-settings__card" title={text("title")}>
          <Table
            columns={[
              { dataIndex: "code", key: "code", render: (code: string) => text(`rules.${code}`), title: text("info") },
              { dataIndex: "severity", key: "severity", render: severityTag, title: text("level") },
              {
                key: "skip",
                render: (_, { severity }) => text(`${severity}.skip`),
                title: text("skippable"),
              },
            ]}
            dataSource={[...ORDER_CHECKS]}
            pagination={false}
            rowKey="code"
            scroll={{ x: "max-content" }}
            size="small"
          />
        </Card>
      </Col>
      <Col xl={9} xs={24}>
        <Card title={text("compare")}>
          <Flex gap={16} vertical>
            {(["BLOCKING", "WARNING"] as const).map((severity) => (
              <div key={severity}>
                {severityTag(severity)}
                <Typography.Paragraph className="ai-settings__note">{text(`${severity}.meaning`)}</Typography.Paragraph>
              </div>
            ))}
            <Divider style={{ margin: 0 }} />
            <Typography.Text type="secondary">{text("source")}</Typography.Text>
          </Flex>
        </Card>
      </Col>
    </Row>
  );
};
