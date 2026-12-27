/** Người phụ thuộc và tài khoản nhận lương: chỉ người xem được hồ sơ nhân sự mới thấy. */
import { Alert, Descriptions, Flex, Table, type TableColumnsType } from "antd";
import { useTranslation } from "react-i18next";

import { RecordArea } from "@/components/drivers/profile/RecordArea";
import { RecordCard } from "@/components/drivers/profile/RecordCard";
import { RecordMenu } from "@/components/drivers/profile/RecordMenu";
import { RetiredTag } from "@/components/drivers/profile/RetiredTag";
import { StatusTag } from "@/components/ui/StatusTag";
import { useDriverRecords } from "@/hooks/drivers/useDriverRecords";
import { useDriverRecordText } from "@/hooks/drivers/useDriverRecordText";
import type { DriverDependentView } from "@/types/drivers/driver-profile.types";
import type { OpenRecordAction } from "@/types/drivers/driverRecordAction.types";
import { activeFirst, maskedNumber } from "@/utils/drivers/driverRecordValues";

interface HrCardProps {
  driverId: string;
  onAction: OpenRecordAction;
}

export const DependentsCard = ({ driverId, onAction }: HrCardProps) => {
  const { t } = useTranslation();
  const { date, fieldName } = useDriverRecordText();
  const query = useDriverRecords(driverId, "dependents");

  const columns: TableColumnsType<DriverDependentView> = [
    {
      key: "fullName",
      title: fieldName("fullName"),
      render: (_, { active, fullName }) => (active ? fullName : <>{fullName} <RetiredTag /></>),
    },
    { dataIndex: "relationship", key: "relationship", title: fieldName("relationship") },
    { key: "dateOfBirth", title: fieldName("dateOfBirth"), render: (_, item) => date(item.dateOfBirth) },
    { key: "taxCode", title: fieldName("taxCode"), render: (_, item) => maskedNumber(item.taxCode) },
    { key: "deductionStartDate", title: fieldName("deductionStartDate"), render: (_, item) => date(item.deductionStartDate) },
    {
      key: "actions",
      width: 56,
      render: (_, item) => (
        <RecordMenu name={item.fullName} onAction={onAction} record={{ ...item }} section="dependents" />
      ),
    },
  ];

  return (
    <RecordCard isTable onAction={onAction} section="dependents">
      <RecordArea inTable queries={[query]}>
        <Table<DriverDependentView>
          columns={columns}
          dataSource={activeFirst(query.data?.items)}
          locale={{ emptyText: t("driverProfile.empty.dependents") }}
          pagination={false}
          rowKey="id"
          scroll={{ x: "max-content" }}
          size="middle"
        />
      </RecordArea>
    </RecordCard>
  );
};

export const BankAccountsCard = ({ driverId, onAction }: HrCardProps) => {
  const { t } = useTranslation();
  const { fieldName } = useDriverRecordText();
  const query = useDriverRecords(driverId, "bank-accounts");
  const accounts = activeFirst(query.data?.items);

  return (
    <RecordCard onAction={onAction} section="bank-accounts">
      <RecordArea empty={accounts.length === 0 ? t("driverProfile.empty.bank-accounts") : undefined} queries={[query]}>
        <Flex gap={16} vertical>
          {accounts.map((account) => (
            <Descriptions
              className="resource-detail-view"
              column={1}
              extra={<RecordMenu name={account.bankName} onAction={onAction} record={{ ...account }} section="bank-accounts" />}
              items={[
                { key: "accountNumber", label: fieldName("accountNumber"), children: maskedNumber(account.accountNumber) },
                { key: "accountHolderName", label: fieldName("accountHolderName"), children: account.accountHolderName },
              ]}
              key={account.id}
              size="small"
              title={
                <Flex align="center" gap={8} wrap>
                  {account.bankName}
                  {account.primary ? <StatusTag label={t("driverProfile.values.primaryAccount")} tone="success" /> : null}
                  {account.active ? null : <RetiredTag />}
                </Flex>
              }
            />
          ))}
          <Alert message={t("driverProfile.bankNotice")} showIcon type="info" />
        </Flex>
      </RecordArea>
    </RecordCard>
  );
};
