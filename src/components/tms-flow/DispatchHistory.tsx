/** Tab "Đề xuất trước đây": mỗi dòng là một lần xếp xe, bấm vào xem chi tiết. */
import { Button, Card, Skeleton, Table, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { DispatchHistoryDrawer } from "@/components/tms-flow/DispatchHistoryDrawer";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { HISTORY_PAGE_SIZE, useDispatchHistory, type DispatchHistoryRow } from "@/hooks/tms-flow/useDispatchHistory";
import { ApiHttpError } from "@/lib/httpError";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { milesToKm } from "@/utils/loads/loadUnits";
import { isWrittenByAi } from "@/utils/tms-flow/dispatchChecks";
import { decisionOutcome, DISPATCH_OUTCOME_TONES } from "@/utils/tms-flow/dispatchHistory";

export function DispatchHistory() {
  const { t } = useTranslation();
  const format = useLoadFormat();
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string>();
  const history = useDispatchHistory(page);
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.history.${key}`, values);

  if (history.error) {
    if (history.error instanceof ApiHttpError && history.error.statusCode === 403) return <ForbiddenState />;
    return (
      <QueryErrorState
        description={apiErrorText(history.error, t, text("error"))}
        onRetry={history.refetch}
        retrying={history.refetching}
      />
    );
  }

  /** Ô lấy từ chi tiết: chờ tải, hoặc nói rõ là chưa tải được. */
  const fromDetail = (render: (row: DispatchHistoryRow) => React.ReactNode) => (_: unknown, row: DispatchHistoryRow) => {
    if (row.isDetailLoading) return <Skeleton.Button active size="small" />;
    if (row.isDetailError) return <Typography.Text type="secondary">{text("rowError")}</Typography.Text>;
    return render(row);
  };

  const open = history.rows.find(({ session }) => session.id === openId);

  return (
    <Card className="table-card" data-testid="dispatch-history">
      <Table<DispatchHistoryRow>
        columns={[
          {
            key: "number",
            title: text("columns.number"),
            render: (_, { session }) => (
              <TwoLineCell
                main={
                  <Button className="link-cell" onClick={() => setOpenId(session.id)} type="link">
                    {text("number", { number: session.number })}
                  </Button>
                }
                sub={session.startedAt ? format.dayTime(session.startedAt) : null}
              />
            ),
          },
          { key: "order", title: text("columns.order"), render: fromDetail(({ load }) => load?.number ?? "—") },
          {
            key: "truck",
            title: text("columns.truck"),
            render: fromDetail(({ main }) =>
              main ? <TwoLineCell main={main.truckNumber} sub={main.driverName} /> : text("noTruck")),
          },
          {
            key: "score",
            align: "right",
            title: text("columns.score"),
            render: fromDetail(({ main }) =>
              main?.score == null ? "—" : <Typography.Text strong>{format.number(Number(main.score), 1)}</Typography.Text>),
          },
          {
            key: "deadhead",
            align: "right",
            title: text("columns.deadhead"),
            render: fromDetail(({ main }) =>
              main?.metrics?.deadheadMiles == null ? "—" : format.number(milesToKm(main.metrics.deadheadMiles))),
          },
          {
            key: "method",
            title: text("columns.method"),
            render: fromDetail(({ main }) => {
              if (!main) return "—";
              return isWrittenByAi(main)
                ? <TwoLineCell main={text("method.ai")} sub={text("method.aiHint")} />
                : text("method.formula");
            }),
          },
          {
            key: "status",
            title: text("columns.status"),
            render: fromDetail(({ main }) => {
              const outcome = main ? decisionOutcome(main) : "none";
              return <StatusTag label={text(`status.${outcome}`)} tone={DISPATCH_OUTCOME_TONES[outcome]} />;
            }),
          },
        ]}
        dataSource={history.rows}
        loading={history.isLoading || (history.refetching && history.rows.length === 0)}
        locale={{ emptyText: text("empty") }}
        pagination={{ current: page, onChange: setPage, pageSize: HISTORY_PAGE_SIZE, showSizeChanger: false, total: history.total, hideOnSinglePage: true }}
        rowKey={({ session }) => session.id}
        scroll={{ x: "max-content" }}
      />
      <DispatchHistoryDrawer onClose={() => setOpenId(undefined)} row={open} />
    </Card>
  );
}
