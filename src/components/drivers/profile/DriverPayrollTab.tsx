/** Tab Lương: quyết toán của tài xế theo từng kỳ và cách đang trả công. */
import { Alert, Button, Card, Col, Descriptions, Row, Skeleton, Table, type TableColumnsType } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { StatusTag } from "@/components/ui/StatusTag";
import { recordPath, routes } from "@/constants/routes";
import { useDriverRecordText } from "@/hooks/drivers/useDriverRecordText";
import { useDriverPayPolicies } from "@/hooks/settlements/driverPayPolicy.query";
import { usePayPeriods, useSettlements } from "@/hooks/settlements/settlement.query";
import type { DriverDirectoryItem } from "@/types/drivers/driver-profile.types";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { ATTENDANCE_TIME_ZONE, formatDateInZone } from "@/utils/drivers/attendance";
import { formatPayRate, payPolicyInEffect } from "@/utils/drivers/driverPayPolicy";
import { formatDriverSalary } from "@/utils/drivers/driverSalary";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { statusTone } from "@/utils/status/statusTone";

interface DriverPayrollTabProps {
  /** Bỏ trống khi người đang dùng chỉ được xem hồ sơ nhân sự, không được xem danh sách tài xế. */
  driver?: DriverDirectoryItem;
  driverId: string;
}

export const DriverSettlementsCard = ({ driverId }: Pick<DriverPayrollTabProps, "driverId">) => {
  const { t } = useTranslation();
  const { date, money } = useDriverRecordText();
  const { payPeriods } = usePayPeriods();
  const { error, isError, isFetching, isLoading, refetch, settlements } = useSettlements({ driverId });
  const periods = new Map(payPeriods.map((period) => [period.id, period]));
  const startOf = ({ payPeriodId }: DriverSettlementView) => periods.get(payPeriodId)?.startDate ?? "";
  const title = (key: string) => t(`driverProfile.payroll.${key}`);

  const columns: TableColumnsType<DriverSettlementView> = [
    {
      key: "period",
      title: title("period"),
      render: (_, item) => {
        const period = periods.get(item.payPeriodId);
        return (
          <Link to={recordPath(routes.resources.settlements.show, item.id)}>
            {period
              ? t("driverProfile.payroll.periodRange", { from: date(period.startDate), to: date(period.endDate) })
              : (item.payPeriodCode ?? item.settlementNumber)}
          </Link>
        );
      },
    },
    { align: "right", key: "earnings", title: title("earnings"), render: (_, item) => money(item.grossEarnings, item.currency) },
    {
      align: "right",
      key: "reimbursements",
      title: title("reimbursements"),
      render: (_, item) => money(item.reimbursementAmount, item.currency),
    },
    { align: "right", key: "deductions", title: title("deductions"), render: (_, item) => money(item.deductionAmount, item.currency) },
    {
      align: "right",
      key: "net",
      title: title("net"),
      render: (_, item) => <strong>{money(item.settlementNet, item.currency)}</strong>,
    },
    {
      key: "status",
      title: title("status"),
      render: (_, { status }) => (
        <StatusTag label={t(`settlements.statuses.${status.toLowerCase()}`, { defaultValue: status })} tone={statusTone(status, "payroll")} />
      ),
    },
  ];

  return (
    <Card className="table-card" title={title("settlements")}>
      {isLoading ? (
        <Skeleton active className="table-card__state" paragraph={{ rows: 3 }} title={false} />
      ) : isError ? (
        <Alert
          action={<Button loading={isFetching} onClick={refetch} size="small">{t("actions.retry")}</Button>}
          className="table-card__state"
          message={apiErrorText(error, t, t("crud.loadError"))}
          showIcon
          type="warning"
        />
      ) : (
        <Table<DriverSettlementView>
          columns={columns}
          dataSource={[...settlements].sort((left, right) => startOf(right).localeCompare(startOf(left)))}
          locale={{ emptyText: title("noSettlement") }}
          pagination={settlements.length > 10 ? { pageSize: 10, showSizeChanger: false } : false}
          rowKey="id"
          scroll={{ x: "max-content" }}
          size="middle"
        />
      )}
    </Card>
  );
};

/** Chính sách riêng của tài xế, không có thì chính sách mặc định của công ty. */
export const DriverPayCard = ({ driver, driverId }: DriverPayrollTabProps) => {
  const { i18n, t } = useTranslation();
  const { date } = useDriverRecordText();
  const locale = toIntlLocale(i18n.language);
  const { isLoading, policies } = useDriverPayPolicies();
  const policy = payPolicyInEffect(policies, driverId, formatDateInZone(new Date(), ATTENDANCE_TIME_ZONE));
  const text = (key: string) => t(`driverProfile.payroll.${key}`);

  const items = [
    ...(policy
      ? [
          { key: "method", children: t(`settlements.payMethods.${policy.payMethod}`) },
          { key: "rate", children: formatPayRate(policy, t, locale) },
          {
            key: "policy",
            children: policy.driverId ? policy.name : t("driverProfile.payroll.companyPolicy", { name: policy.name }),
          },
          { key: "effectiveFrom", children: date(policy.effectiveFrom) },
        ]
      : [{ key: "policy", children: text(isLoading ? "loading" : "noPolicy") }]),
    ...(driver ? [{ key: "baseSalary", children: formatDriverSalary(driver, t, locale) ?? t("drivers.salary.none") }] : []),
  ];
  return (
    <Card title={text("title")}>
      <Descriptions
        className="resource-detail-view"
        column={1}
        items={items.map((item) => ({ ...item, label: text(item.key) }))}
        size="small"
      />
    </Card>
  );
};

export const DriverPayrollTab = (props: DriverPayrollTabProps) => (
  <Row gutter={[16, 16]}>
    <Col lg={16} xs={24}>
      <DriverSettlementsCard driverId={props.driverId} />
    </Col>
    <Col lg={8} xs={24}>
      <DriverPayCard {...props} />
    </Col>
  </Row>
);
