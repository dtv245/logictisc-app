/** Tab Cá nhân: thông tin cá nhân, liên hệ khẩn cấp, công việc; phần nhân sự hiện theo quyền. */
import { Button, Card, Col, Descriptions, Flex, Row } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { BankAccountsCard, DependentsCard } from "@/components/drivers/profile/HrCards";
import { RecordArea } from "@/components/drivers/profile/RecordArea";
import { RecordCard } from "@/components/drivers/profile/RecordCard";
import { RecordMenu } from "@/components/drivers/profile/RecordMenu";
import { RetiredTag } from "@/components/drivers/profile/RetiredTag";
import { StatusTag } from "@/components/ui/StatusTag";
import { DRIVER_RECORD_SECTIONS } from "@/constants/driverRecords";
import { recordPath, routes } from "@/constants/routes";
import { useDriverAccess } from "@/hooks/drivers/useDriverAccess";
import { useDriverPersonalProfile, useDriverRecords } from "@/hooks/drivers/useDriverRecords";
import { useDriverRecordText } from "@/hooks/drivers/useDriverRecordText";
import type { DriverTrips } from "@/hooks/drivers/useDriverTrips";
import type { DriverDirectoryItem } from "@/types/drivers/driver-profile.types";
import type { OpenRecordAction } from "@/types/drivers/driverRecordAction.types";
import { activeFirst } from "@/utils/drivers/driverRecordValues";
import { displayValue } from "@/utils/formatters/display";
import { telHref } from "@/utils/formatters/phone";
import { statusTone } from "@/utils/status/statusTone";

interface DriverPersonalTabProps {
  driver: DriverDirectoryItem;
  onAction: OpenRecordAction;
  trips: DriverTrips;
}

type CardProps = Omit<DriverPersonalTabProps, "trips">;

const PersonalCard = ({ driver, onAction }: CardProps) => {
  const { t } = useTranslation();
  const { canEdit, canViewSensitive } = useDriverAccess();
  const { fieldName, text } = useDriverRecordText();
  const query = useDriverPersonalProfile(driver.id);
  const profile = query.data ? { ...query.data } : undefined;

  return (
    <Card
      extra={
        <Flex gap={8} wrap>
          {profile && canViewSensitive("profile") ? (
            <Button onClick={() => onAction({ kind: "sensitive", record: profile, section: "profile" })}>
              {t("driverProfile.actions.sensitive")}
            </Button>
          ) : null}
          {canEdit && query.data !== undefined ? (
            <Button onClick={() => onAction({ kind: "edit", record: profile, section: "profile" })}>
              {t(profile ? "actions.edit" : "driverProfile.add.profile")}
            </Button>
          ) : null}
        </Flex>
      }
      title={t("driverProfile.sections.profile")}
    >
      <RecordArea empty={query.data === null ? t("driverProfile.empty.profile") : undefined} queries={[query]}>
        <Descriptions
          className="resource-detail-view"
          column={{ lg: 3, sm: 2, xs: 1 }}
          items={DRIVER_RECORD_SECTIONS.profile.fields
            .filter(({ kind }) => kind !== "hidden")
            .map((field) => ({
              key: field.key,
              label: fieldName(field.key),
              children: text(field, profile ?? {}),
              // Địa chỉ dài, chiếm cả hàng cho dễ đọc.
              span: field.kind === "textarea" ? "filled" : 1,
            }))}
          size="small"
        />
      </RecordArea>
    </Card>
  );
};

const EmergencyContactsCard = ({ driver, onAction }: CardProps) => {
  const { t } = useTranslation();
  const { fieldName } = useDriverRecordText();
  const query = useDriverRecords(driver.id, "emergency-contacts");
  const contacts = activeFirst(query.data?.items);

  return (
    <RecordCard onAction={onAction} section="emergency-contacts">
      <RecordArea empty={contacts.length === 0 ? t("driverProfile.empty.emergency-contacts") : undefined} queries={[query]}>
        <Flex gap={16} vertical>
          {contacts.map((contact) => (
            <Descriptions
              className="resource-detail-view"
              column={1}
              extra={<RecordMenu name={contact.fullName} onAction={onAction} record={{ ...contact }} section="emergency-contacts" />}
              items={[
                {
                  key: "phoneNumber",
                  label: fieldName("phoneNumber"),
                  children: <a href={telHref(contact.phoneNumber)}>{contact.phoneNumber}</a>,
                },
                { key: "address", label: fieldName("address"), children: displayValue(contact.address) },
              ]}
              key={contact.id}
              size="small"
              title={
                <Flex align="center" gap={8} wrap>
                  {contact.fullName}, {contact.relationship.toLocaleLowerCase()}
                  {contact.active ? null : <RetiredTag />}
                </Flex>
              }
            />
          ))}
        </Flex>
      </RecordArea>
    </RecordCard>
  );
};

const WorkCard = ({ driver, trips }: Omit<DriverPersonalTabProps, "onAction">) => {
  const { t } = useTranslation();
  const { date } = useDriverRecordText();
  const { canViewHr } = useDriverAccess();
  const truck = trips.assigned?.vehicle.truck;
  const status = driver.status.toUpperCase();
  const address = [driver.addressLine1, driver.addressLine2, driver.addressCity, driver.addressState]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(", ");
  const items = [
    { key: "joined", children: date(driver.joinedDate) },
    {
      key: "employment",
      children: (
        <StatusTag label={t(`drivers.status.${status}`, { defaultValue: driver.status })} tone={statusTone(status, "drivers")} />
      ),
    },
    ...(canViewHr
      ? [{ key: "salaryType", children: t(`drivers.salaryTypes.${driver.salaryType}`, { defaultValue: driver.salaryType }) }]
      : []),
    {
      key: "vehicle",
      children: truck ? (
        <Link to={recordPath(routes.resources.trucks.show, truck.id)}>{trips.assigned?.vehicle.plate}</Link>
      ) : t("drivers.noVehicle"),
    },
    { key: "email", children: displayValue(driver.email) },
    { key: "address", children: address || "—" },
  ];
  return (
    <Card title={t("driverProfile.work.title")}>
      <Descriptions
        className="resource-detail-view"
        column={1}
        items={items.map((item) => ({ ...item, label: t(`driverProfile.work.${item.key}`) }))}
        size="small"
      />
    </Card>
  );
};

export const DriverPersonalTab = ({ driver, onAction, trips }: DriverPersonalTabProps) => {
  const { canViewHr } = useDriverAccess();
  return (
    <Row gutter={[16, 16]}>
      <Col lg={14} xs={24}>
        <Flex gap={16} vertical>
          <PersonalCard driver={driver} onAction={onAction} />
          {canViewHr ? <DependentsCard driverId={driver.id} onAction={onAction} /> : null}
        </Flex>
      </Col>
      <Col lg={10} xs={24}>
        <Flex gap={16} vertical>
          <EmergencyContactsCard driver={driver} onAction={onAction} />
          {canViewHr ? <BankAccountsCard driverId={driver.id} onAction={onAction} /> : null}
          <WorkCard driver={driver} trips={trips} />
        </Flex>
      </Col>
    </Row>
  );
};
