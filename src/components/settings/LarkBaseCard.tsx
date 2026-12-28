import { SyncOutlined } from "@ant-design/icons";
import { Button, Card, Flex, Table, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { LarkConflictsModal } from "@/components/settings/LarkConflictsModal";
import { StatusTag } from "@/components/ui/StatusTag";
import type { LarkRun } from "@/hooks/lark/useLarkSettings";
import type { LarkBaseTable, LarkSettings } from "@/types/lark/larkSettings.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

interface LarkBaseCardProps {
  base: LarkSettings["base"];
  isBusy: boolean;
  run: LarkRun;
}

const SYNC_TIME: Intl.DateTimeFormatOptions = {
  day: "2-digit", hour: "2-digit", hourCycle: "h23", minute: "2-digit", month: "2-digit", year: "numeric",
};

/** Lark Base: bảng nào đã đồng bộ, dòng nào hai bên khác nhau. */
export const LarkBaseCard = ({ base, isBusy, run }: LarkBaseCardProps) => {
  const { i18n, t } = useTranslation();
  const [openTable, setOpenTable] = useState<LarkBaseTable["key"]>();
  const text = (key: string, values?: Record<string, unknown>) => t(`larkSettings.base.${key}`, values);
  const isLive = base.environment === "live";

  return (
    <Card
      className="lark-settings__card lark-settings__card--table"
      extra={<StatusTag label={text(base.environment)} tone={isLive ? "success" : "processing"} />}
      title={text("title")}
    >
      <Table<LarkBaseTable>
        columns={[
          { key: "name", render: (_, { key }) => text(`tables.${key}`), title: text("columns.table") },
          {
            key: "at",
            render: (_, { lastSyncedAt }) =>
              lastSyncedAt
                ? formatDateTime(lastSyncedAt, { format: SYNC_TIME, locale: toIntlLocale(i18n.language) })
                : text("never"),
            title: text("columns.at"),
          },
          { key: "rows", render: (_, { key, rows }) => text(`rows.${key}`, { count: rows }), title: text("columns.rows") },
          {
            key: "state",
            render: (_, { conflicts, key, lastSyncedAt }) =>
              conflicts.length ? (
                <Button className="link-cell" onClick={() => setOpenTable(key)} type="link">
                  <StatusTag label={text("conflictCount", { count: conflicts.length })} tone="warning" />
                </Button>
              ) : (
                <StatusTag label={text(lastSyncedAt ? "synced" : "waiting")} tone={lastSyncedAt ? "success" : "neutral"} />
              ),
            title: text("columns.state"),
          },
        ]}
        dataSource={[...base.tables]}
        pagination={false}
        rowKey="key"
        scroll={{ x: "max-content" }}
        size="middle"
      />
      <Flex align="flex-start" className="lark-settings__foot" gap={12} vertical>
        <Typography.Text type="secondary">{text("privacy")}</Typography.Text>
        <Button
          disabled={isBusy}
          icon={<SyncOutlined aria-hidden />}
          onClick={() => void run((source) => source.sync(), text("syncDone"))}
        >
          {text("sync")}
        </Button>
      </Flex>
      <LarkConflictsModal
        conflicts={base.tables.find(({ key }) => key === openTable)?.conflicts ?? []}
        isBusy={isBusy}
        onClose={() => setOpenTable(undefined)}
        run={run}
      />
    </Card>
  );
};
