/** Mở lại bảng lương: các bảng đã mở trên máy này, hoặc dán địa chỉ của bảng lập ở máy khác. */
import { CloseOutlined } from "@ant-design/icons";
import { Button, Card, Flex, Form, Input, Skeleton, Space, Typography } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { PayrollStatusTag } from "@/components/payroll/PayrollStatusTag";
import { payrollPath } from "@/constants/routes";
import { usePayrollRun } from "@/hooks/payroll/usePayrollRun";
import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import { usePayrollTitle } from "@/hooks/payroll/usePayrollTitle";
import { findPayrollId, payrollTotal } from "@/utils/payroll/payrollRows";

const RecentPayroll = ({ id, onForget }: { id: string; onForget: (id: string) => void }) => {
  const { t } = useTranslation();
  const { money } = usePayrollText();
  const titleOf = usePayrollTitle();
  const { isLoading, run } = usePayrollRun(id);
  if (isLoading) return <Skeleton active paragraph={false} />;
  return (
    <Flex align="flex-start" gap={8} justify="space-between">
      {run ? (
        <Flex gap={4} vertical>
          <Flex align="center" gap={8} wrap>
            <Link to={payrollPath(id)}>{titleOf(run.payPeriodId)}</Link>
            <PayrollStatusTag status={run.status} />
          </Flex>
          <Typography.Text type="secondary">
            {t("payrollRuns.table.title", { count: run.items.length })}, {money(payrollTotal(run.items, "net"), run.currency)}
          </Typography.Text>
        </Flex>
      ) : (
        <Typography.Text type="secondary">{t("payrollRuns.recent.failed")}</Typography.Text>
      )}
      <Button
        aria-label={t("payrollRuns.recent.forget")}
        icon={<CloseOutlined />}
        onClick={() => onForget(id)}
        size="small"
        title={t("payrollRuns.recent.forget")}
        type="text"
      />
    </Flex>
  );
};

interface RecentPayrollsProps {
  ids: readonly string[];
  onForget: (id: string) => void;
  onOpen: (id: string) => void;
}

export const RecentPayrolls = ({ ids, onForget, onOpen }: RecentPayrollsProps) => {
  const { t } = useTranslation();
  const text = (key: string) => t(`payrollRuns.recent.${key}`);

  return (
    <Card title={text("title")}>
      <Flex gap={16} vertical>
        <Typography.Text type="secondary">{text(ids.length > 0 ? "text" : "empty")}</Typography.Text>
        {ids.map((id) => <RecentPayroll id={id} key={id} onForget={onForget} />)}
        <Form<{ address: string }>
          layout="vertical"
          onFinish={({ address }) => {
            const id = findPayrollId(address);
            if (id) onOpen(id);
          }}
        >
          <Form.Item label={text("find")} style={{ marginBottom: 0 }}>
            <Space.Compact style={{ width: "100%" }}>
              <Form.Item
                name="address"
                noStyle
                rules={[{
                  validator: (_, value?: string) =>
                    findPayrollId(value ?? "") ? Promise.resolve() : Promise.reject(new Error(text("findInvalid"))),
                }]}
              >
                <Input allowClear aria-label={text("findHint")} placeholder={text("findHint")} />
              </Form.Item>
              <Button htmlType="submit">{text("open")}</Button>
            </Space.Compact>
          </Form.Item>
        </Form>
      </Flex>
    </Card>
  );
};
