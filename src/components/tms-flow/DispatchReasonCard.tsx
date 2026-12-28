/** Vì sao app xếp xe đang chọn ở hạng đó, so với các xe còn lại, và những xe bị loại. */
import { RobotOutlined } from "@ant-design/icons";
import { Card, Collapse, Flex, Progress, Table, Typography, theme } from "antd";
import { useTranslation } from "react-i18next";

import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { useDispatchSuggestion } from "@/hooks/tms-flow/useDispatchSuggestion";
import type { Load } from "@/types/loads/load.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import { milesToKm } from "@/utils/loads/loadUnits";
import { statusColors } from "@/utils/status/statusPalette";
import { isWrittenByAi, loadWeightKg } from "@/utils/tms-flow/dispatchChecks";
import type { ExcludedTruck } from "@/utils/tms-flow/dispatchEvidence";
import { summarizeSuggestionReasoning } from "@/utils/tms-flow/suggestionAssessment";

const Reasoning = ({ suggestion }: { suggestion: TmsAiSuggestion }) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  if (!isWrittenByAi(suggestion)) {
    return (
      <Typography.Paragraph type="secondary">
        {t("dispatchBoard.reason.byFormula")} {t("dispatchBoard.reason.formulaBasis")}
      </Typography.Paragraph>
    );
  }
  const { background, border, text } = statusColors("suggestion", token);
  return (
    <Flex align="flex-start" className="dispatch-ai-note" gap={12} style={{ background, borderColor: border }}>
      <RobotOutlined style={{ color: text, fontSize: 18, marginTop: 2 }} />
      <Flex gap={4} vertical>
        <span>{summarizeSuggestionReasoning(suggestion.reasoning).join(" ")}</span>
        <Typography.Text className="dispatch-ai-note__source" type="secondary">{t("dispatchBoard.reason.byAi")}</Typography.Text>
      </Flex>
    </Flex>
  );
};

/** Bảng xe bị loại; câu lạ của backend thì hiện nguyên văn. */
const ExcludedTable = ({ rows }: { rows: ExcludedTruck[] }) => {
  const { t } = useTranslation();
  const text = (key: string) => t(`dispatchBoard.excluded.${key}`);
  return (
    <Table<ExcludedTruck>
      columns={[
        { key: "subject", title: text("subject"), render: (_, { subject }) => subject ?? "—" },
        { key: "reason", title: text("reason"), render: (_, row) => (row.reason ? text(`reasons.${row.reason}`) : row.text) },
        { key: "fix", title: text("fix"), render: (_, { reason }) => (reason ? text(`fixes.${reason}`) : "—") },
      ]}
      dataSource={rows}
      pagination={false}
      rowKey="text"
      scroll={{ x: "max-content" }}
    />
  );
};

export function DispatchReasonCard({ dispatch, load }: { dispatch: ReturnType<typeof useDispatchSuggestion>; load: Load }) {
  const { t } = useTranslation();
  const format = useLoadFormat();
  const { excluded, selected, session, suggestions, truckOf } = dispatch;
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.reason.${key}`, values);
  const weight = loadWeightKg(load);

  return (
    <Card
      className="table-card"
      data-testid="dispatch-reason"
      extra={
        session ? (
          <Typography.Text type="secondary">
            {text("session", { number: session.number, time: session.startedAt ? format.dayTime(session.startedAt) : "" })}
          </Typography.Text>
        ) : null
      }
      title={
        selected
          ? text("title", { rank: selected.rank ?? 1, truck: selected.truckNumber ?? "" })
          : t("dispatchBoard.trucks.notFound")
      }
    >
      {selected ? (
        <>
          <div className="dispatch-reason"><Reasoning suggestion={selected} /></div>
          <Table<TmsAiSuggestion>
            columns={[
              {
                key: "truck",
                title: text("columns.truck"),
                render: (_, { driverName, truckNumber }) => (
                  <TwoLineCell main={<Typography.Text strong>{truckNumber}</Typography.Text>} sub={driverName} />
                ),
              },
              {
                key: "score",
                title: text("columns.score"),
                width: 140,
                render: (_, { score }) =>
                  score == null ? "—" : (
                    <Flex vertical>
                      <Typography.Text strong>{format.number(Number(score), 1)}</Typography.Text>
                      <Progress percent={Number(score)} showInfo={false} size="small" />
                    </Flex>
                  ),
              },
              {
                key: "deadhead",
                title: text("columns.deadhead"),
                render: (_, { metrics }) =>
                  metrics?.deadheadMiles == null ? "—" : `${format.number(milesToKm(metrics.deadheadMiles))} km`,
              },
              {
                key: "driving",
                title: text("columns.driving"),
                render: (_, { metrics }) =>
                  metrics?.hosRemainingHours == null ? "—" : text("hours", { hours: format.number(metrics.hosRemainingHours, 1) }),
              },
              {
                key: "load",
                title: text("columns.load"),
                render: (_, { truckId }) => {
                  const capacity = truckOf(truckId)?.vehicleCapacity;
                  return weight && capacity ? (
                    <TwoLineCell
                      main={`${format.number((weight / capacity) * 100)}%`}
                      sub={t("dispatchBoard.checks.details.capacityOk", { capacity: format.number(capacity), weight: format.number(weight) })}
                    />
                  ) : "—";
                },
              },
            ]}
            dataSource={suggestions}
            pagination={false}
            rowClassName={({ decisionId }) => (decisionId === selected.decisionId ? "ant-table-row-selected" : "")}
            rowKey="decisionId"
            scroll={{ x: "max-content" }}
          />
        </>
      ) : null}
      {excluded.length > 0 ? (
        <Collapse
          className="dispatch-excluded"
          defaultActiveKey={selected ? [] : ["excluded"]}
          ghost
          items={[{
            key: "excluded",
            label: t("dispatchBoard.excluded.title", { count: excluded.length }),
            children: <ExcludedTable rows={excluded} />,
          }]}
          // Đổi giữa có và không có đề xuất thì mở lại theo mặc định mới.
          key={selected ? "closed" : "open"}
        />
      ) : null}
    </Card>
  );
}
