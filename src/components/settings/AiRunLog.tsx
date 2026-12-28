/** Tab "Nhật ký": mọi lần AI chạy, lọc theo kết quả và theo việc. Backend không cho xóa. */
import { Button, Select, Table, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { AiRunDrawer } from "@/components/settings/AiRunDrawer";
import { ResourceStatusTabs } from "@/components/crud/ResourceStatusTabs";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { DEFAULT_LIST_PAGE_SIZE } from "@/constants/pagination";
import { useAiRuns } from "@/hooks/ai/useAiRuns";
import { useAiRunText } from "@/hooks/ai/useAiRunText";
import { ApiHttpError } from "@/lib/httpError";
import type { AiRun } from "@/types/ai/aiSettings.types";
import { AI_RUN_OUTCOME_TONES, AI_RUN_STATUSES, AI_RUN_TYPES, aiRunOutcome } from "@/utils/ai/aiRunLog";
import { apiErrorText } from "@/utils/http/apiErrorText";

export const AiRunLog = () => {
  const { t } = useTranslation();
  const format = useAiRunText();
  const { text } = format;
  const [filter, setFilter] = useState<{ page: number; status?: string; type?: string }>({ page: 1 });
  const [openId, setOpenId] = useState<string>();
  const { list, loadNumbers } = useAiRuns({ ...filter, size: DEFAULT_LIST_PAGE_SIZE });
  const { data, error, isFetching, isPreviousData, refetch } = list;

  if (error instanceof ApiHttpError && error.statusCode === 403) return <ForbiddenState />;
  const open = data?.items.find(({ id }) => id === openId);
  const numberOf = (run?: AiRun) => (run?.loadId ? loadNumbers.get(run.loadId) : undefined);

  return (
    <div className="resource-list-card" data-testid="ai-run-log">
      <ResourceStatusTabs
        extra={
          <Select
            allowClear
            aria-label={text("typeFilter")}
            onChange={(type?: string) => setFilter({ ...filter, page: 1, type })}
            options={AI_RUN_TYPES.map((value) => ({ label: text(`types.${value}`), value }))}
            placeholder={text("anyType")}
            popupMatchSelectWidth={false}
            style={{ width: 200 }}
            value={filter.type}
          />
        }
        label={text("tabs.label")}
        labelOf={(status) => text(`tabs.${status}`)}
        onChange={(status) => setFilter({ ...filter, page: 1, status })}
        statuses={AI_RUN_STATUSES}
        value={filter.status}
      />
      {error ? (
        <QueryErrorState
          description={apiErrorText(error, t, text("error"))}
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : (
        <Table<AiRun>
          columns={[
            {
              key: "at",
              render: (_, run) => <TwoLineCell main={format.time(run)} sub={format.day(run)} />,
              title: text("columns.at"),
            },
            {
              key: "type",
              render: (_, run) => (
                <TwoLineCell
                  main={<Button className="link-cell" onClick={() => setOpenId(run.id)} type="link">{format.type(run)}</Button>}
                  sub={numberOf(run) ? text("orderNumber", { number: numberOf(run) }) : null}
                />
              ),
              title: text("columns.type"),
            },
            { key: "sent", render: (_, run) => format.sent(run), title: text("columns.sent") },
            {
              align: "right",
              key: "tokens",
              render: (_, { inputTokens, outputTokens }) =>
                inputTokens + outputTokens > 0 ? (
                  <TwoLineCell
                    main={text("tokensIn", { value: format.number(inputTokens) })}
                    sub={text("tokensOut", { value: format.number(outputTokens) })}
                  />
                ) : <Typography.Text type="secondary">{text("noTokens")}</Typography.Text>,
              title: text("columns.tokens"),
            },
            { align: "right", key: "latency", render: (_, run) => format.latency(run), title: text("columns.latency") },
            {
              key: "outcome",
              render: (_, run) => {
                const outcome = aiRunOutcome(run);
                return <StatusTag label={text(`outcome.${outcome}`)} tone={AI_RUN_OUTCOME_TONES[outcome]} />;
              },
              title: text("columns.outcome"),
            },
          ]}
          dataSource={data?.items ?? []}
          loading={!data || isPreviousData}
          locale={{ emptyText: data ? text(filter.status || filter.type ? "emptyFiltered" : "empty") : " " }}
          pagination={{
            current: filter.page,
            hideOnSinglePage: true,
            onChange: (page) => setFilter({ ...filter, page }),
            pageSize: DEFAULT_LIST_PAGE_SIZE,
            showSizeChanger: false,
            total: data?.totalItems ?? 0,
          }}
          rowKey="id"
          scroll={{ x: "max-content" }}
        />
      )}
      <AiRunDrawer loadNumber={numberOf(open)} onClose={() => setOpenId(undefined)} run={open} />
    </div>
  );
};
