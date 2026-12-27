/** Chi tiết một lần xếp xe: app đề xuất những xe nào và chuyện gì đã xảy ra với từng đề xuất. */
import { Alert, Button, Descriptions, Flex, List, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { LinkButton } from "@/components/ui/LinkButton";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { loadShowPath } from "@/constants/routes";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { DispatchHistoryRow } from "@/hooks/tms-flow/useDispatchHistory";
import { milesToKm } from "@/utils/loads/loadUnits";
import { isWrittenByAi } from "@/utils/tms-flow/dispatchChecks";
import { decisionOutcome, DISPATCH_OUTCOME_TONES } from "@/utils/tms-flow/dispatchHistory";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";
import { formatSuggestionReasoningLine } from "@/utils/tms-flow/suggestionAssessment";

export function DispatchHistoryDrawer({ onClose, row }: { onClose: () => void; row?: DispatchHistoryRow }) {
  const { t } = useTranslation();
  const format = useLoadFormat();
  // Giữ dòng cuối để nội dung không biến mất khi ngăn đang trượt đóng.
  const [shown, setShown] = useState(row);
  if (row && row !== shown) setShown(row);
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.history.${key}`, values);
  const board = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.${key}`, values);

  const main = shown?.main;
  const outcome = main ? decisionOutcome(main) : "none";
  const loadId = main?.loadId ?? shown?.load?.id;
  const { instructions, startedAt, summary } = shown?.session ?? {};

  return (
    <QuickViewDrawer
      footer={
        <>
          <Button onClick={onClose}>{text("detail.close")}</Button>
          {outcome === "approved" && main?.tripId ? (
            <LinkButton to={buildTmsUrl("tripShow", { tripId: main.tripId })} type="primary">{text("detail.trip")}</LinkButton>
          ) : null}
          {outcome === "pending" && loadId ? (
            <LinkButton to={buildTmsUrl("dispatch", { shipmentId: loadId })} type="primary">{text("detail.assign")}</LinkButton>
          ) : null}
        </>
      }
      onClose={onClose}
      open={row !== undefined}
      tag={shown ? <StatusTag label={text(`status.${outcome}`)} tone={DISPATCH_OUTCOME_TONES[outcome]} /> : null}
      title={text("detail.title", { number: shown?.session.number ?? "" })}
    >
      <Flex gap={24} vertical>
        {outcome === "failed" ? (
          <Alert description={text("detail.failedBody")} message={text("detail.failedTitle")} showIcon type="warning" />
        ) : null}
        <Descriptions
          className="resource-detail-view"
          column={1}
          items={[
            { label: text("detail.startedAt"), children: startedAt ? format.dayTime(startedAt) : null },
            {
              label: text("detail.order"),
              children: loadId ? <Link to={loadShowPath(loadId)}>{shown?.load?.number ?? t("dispatchBoard.notWaiting.open")}</Link> : null,
            },
            { label: text("detail.method"), children: main ? text(isWrittenByAi(main) ? "method.ai" : "method.formula") : null },
          ].filter(({ children }) => children).map((item) => ({ ...item, key: item.label }))}
          size="small"
        />
        {shown?.decisions.length ? (
          <div>
            <Typography.Title level={5} style={{ marginTop: 0 }}>{text("detail.suggested")}</Typography.Title>
            <List className="related-list">
              {shown.decisions.map((decision) => {
                const result = decisionOutcome(decision);
                return (
                  <List.Item key={decision.decisionId}>
                    <TwoLineCell
                      main={[
                        decision.rank ? board("trucks.rank", { rank: decision.rank }) : null,
                        decision.truckNumber,
                        decision.driverName,
                      ].filter(Boolean).join(", ")}
                      sub={[
                        decision.score == null ? null : board("trucks.score", { score: format.number(Number(decision.score), 1) }),
                        decision.metrics?.deadheadMiles == null
                          ? null
                          : board("trucks.deadhead", { km: format.number(milesToKm(decision.metrics.deadheadMiles)) }),
                      ].filter(Boolean).join(", ")}
                    />
                    <StatusTag label={text(`status.${result}`)} tone={DISPATCH_OUTCOME_TONES[result]} />
                  </List.Item>
                );
              })}
            </List>
          </div>
        ) : null}
        {summary || instructions ? (
          <div>
            <Typography.Title level={5} style={{ marginTop: 0 }}>{text("detail.summary")}</Typography.Title>
            {instructions ? <Typography.Paragraph>{text("detail.instructions", { text: instructions })}</Typography.Paragraph> : null}
            {summary ? <Typography.Paragraph type="secondary">{formatSuggestionReasoningLine(summary)}</Typography.Paragraph> : null}
          </div>
        ) : null}
      </Flex>
    </QuickViewDrawer>
  );
}
