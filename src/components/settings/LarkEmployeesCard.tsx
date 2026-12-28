import { Button, Card, Table, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { LarkLinkModal } from "@/components/settings/LarkLinkModal";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import type { LarkRun } from "@/hooks/lark/useLarkSettings";
import type { LarkEmployee } from "@/types/lark/larkSettings.types";

interface LarkEmployeesCardProps {
  employees: readonly LarkEmployee[];
  isBusy: boolean;
  run: LarkRun;
}

/** Nhân viên nào đã ghép với tài khoản Lark, ai còn phải chọn tay. */
export const LarkEmployeesCard = ({ employees, isBusy, run }: LarkEmployeesCardProps) => {
  const { t } = useTranslation();
  const [linking, setLinking] = useState<LarkEmployee>();
  const text = (key: string, values?: Record<string, unknown>) => t(`larkSettings.employees.${key}`, values);

  return (
    <Card
      className="lark-settings__card--table"
      extra={
        <Typography.Text type="secondary">
          {text("linkedCount", { linked: employees.filter(({ isLinked }) => isLinked).length, total: employees.length })}
        </Typography.Text>
      }
      title={text("title")}
    >
      <Table<LarkEmployee>
        columns={[
          { key: "name", render: (_, { name, title }) => <TwoLineCell main={name} sub={title} />, title: text("name") },
          {
            key: "state",
            render: (_, { isLinked }) => (
              <StatusTag label={text(isLinked ? "linked" : "notLinked")} tone={isLinked ? "success" : "warning"} />
            ),
            title: text("account"),
          },
          {
            key: "action",
            render: (_, employee) =>
              employee.isLinked ? (
                <ConfirmActionModal
                  buttonType="link"
                  confirmLabel={text("unlink")}
                  description={text("unlinkHelp")}
                  disabled={isBusy}
                  onConfirm={async () => {
                    await run((source) => source.unlink(employee.id), text("unlinkDone"));
                  }}
                  title={text("unlinkTitle", { name: employee.name })}
                  triggerAriaLabel={text("unlinkLabel", { name: employee.name })}
                  triggerLabel={text("unlink")}
                />
              ) : (
                <Button
                  aria-label={text("linkLabel", { name: employee.name })}
                  disabled={isBusy}
                  onClick={() => setLinking(employee)}
                  type="link"
                >
                  {text("link")}
                </Button>
              ),
            title: text("action"),
          },
        ]}
        dataSource={[...employees]}
        locale={{ emptyText: text("empty") }}
        pagination={false}
        rowKey="id"
        scroll={{ x: "max-content" }}
        size="middle"
      />
      <Typography.Paragraph className="lark-settings__foot" type="secondary">{text("help")}</Typography.Paragraph>
      <LarkLinkModal employee={linking} isBusy={isBusy} onClose={() => setLinking(undefined)} run={run} />
    </Card>
  );
};
