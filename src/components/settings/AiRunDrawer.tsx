/** Chi tiết một lần AI chạy: kết quả, dịch vụ đã dùng và dữ liệu đã gửi đi. */
import { EyeInvisibleOutlined } from "@ant-design/icons";
import { Button, Descriptions, Flex, Typography } from "antd";
import { useState } from "react";
import { Link } from "react-router-dom";

import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { StatusTag } from "@/components/ui/StatusTag";
import { SENT_TO_PROVIDER } from "@/constants/aiRules";
import { loadShowPath } from "@/constants/routes";
import { useAiRunText } from "@/hooks/ai/useAiRunText";
import type { AiRun } from "@/types/ai/aiSettings.types";
import { AI_RUN_OUTCOME_TONES, aiRunOutcome, aiRunSent } from "@/utils/ai/aiRunLog";

interface AiRunDrawerProps {
  loadNumber?: number | string;
  onClose: () => void;
  run?: AiRun;
}

export const AiRunDrawer = ({ loadNumber, onClose, run }: AiRunDrawerProps) => {
  const format = useAiRunText();
  // Giữ dòng cuối để nội dung không biến mất khi ngăn đang trượt đóng.
  const [shown, setShown] = useState({ loadNumber, run });
  if (run && (run !== shown.run || loadNumber !== shown.loadNumber)) setShown({ loadNumber, run });
  const { text } = format;
  const current = shown.run;
  if (!current) return null;

  const outcome = aiRunOutcome(current);
  const sent = aiRunSent(current);
  const { inputTokens, loadId, model, outputTokens, source } = current;
  const usesProvider = sent === "figures";
  const list = (items: readonly { children: React.ReactNode; label: string }[]) => (
    <Descriptions
      className="resource-detail-view"
      column={1}
      items={items.map((item) => ({ ...item, key: item.label }))}
      size="small"
    />
  );

  return (
    <QuickViewDrawer
      footer={<Button onClick={onClose}>{text("close")}</Button>}
      onClose={onClose}
      open={run !== undefined}
      tag={<StatusTag label={text(`outcome.${outcome}`)} tone={AI_RUN_OUTCOME_TONES[outcome]} />}
      title={format.type(current)}
    >
      <Flex gap={24} vertical>
        {list([
          { children: `${format.time(current)}, ${format.day(current)}`, label: text("columns.at") },
          ...(loadId ? [{ children: <Link to={loadShowPath(loadId)}>{shown.loadNumber ?? text("openLoad")}</Link>, label: text("order") }] : []),
          { children: format.summary(current), label: text("columns.outcome") },
          { children: format.latency(current), label: text("columns.latency") },
        ])}
        <div>
          <Typography.Title level={5}>{text("provider")}</Typography.Title>
          {usesProvider ? list([
            ...(model ? [{ children: model, label: text("model") }] : []),
            { children: source, label: text("version") },
            { children: `${format.number(inputTokens)}, ${format.number(outputTokens)}`, label: text("columns.tokens") },
            { children: text("noPrice"), label: text("cost") },
          ]) : list([{ children: text(sent === "nothing" ? "rulesOnly" : "formulaOnly"), label: text("service") }])}
        </div>
        <div>
          <Typography.Title level={5}>{text("sentTitle")}</Typography.Title>
          <Typography.Paragraph>
            {usesProvider ? SENT_TO_PROVIDER.map((key) => text(`sentItems.${key}`)).join(", ") : format.sent(current)}
          </Typography.Paragraph>
          {usesProvider ? (
            <Typography.Text type="secondary"><EyeInvisibleOutlined aria-hidden /> {text("masked")}</Typography.Text>
          ) : null}
        </div>
      </Flex>
    </QuickViewDrawer>
  );
};
