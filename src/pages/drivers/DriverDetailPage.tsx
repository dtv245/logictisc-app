/** Hồ sơ tài xế: thông tin hay cần ở trên, bảy tab ở dưới. Tab đang mở nằm trong địa chỉ trang. */
import { EditOutlined, PhoneOutlined } from "@ant-design/icons";
import { useShow } from "@refinedev/core";
import { Button, Card, Flex, Skeleton } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { DriverAttendanceTab } from "@/components/drivers/attendance/DriverAttendanceTab";
import { DriverPaperAlerts, DriverTripButton } from "@/components/drivers/DriverReadiness";
import { DriverOverviewTab } from "@/components/drivers/profile/DriverOverviewTab";
import { DriverPapersTab } from "@/components/drivers/profile/DriverPapersTab";
import { DriverPayrollTab } from "@/components/drivers/profile/DriverPayrollTab";
import { DriverPersonalTab } from "@/components/drivers/profile/DriverPersonalTab";
import { DriverRecordDialog } from "@/components/drivers/profile/DriverRecordDialog";
import { DriverSafetyTab } from "@/components/drivers/profile/DriverSafetyTab";
import { DriverSummaryCard } from "@/components/drivers/profile/DriverSummaryCard";
import { DriverTripsTab } from "@/components/drivers/profile/DriverTripsTab";
import { ForbiddenState, NotFoundState, QueryErrorState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusTag } from "@/components/ui/StatusTag";
import { recordPath, routes } from "@/constants/routes";
import { useDriverAccess } from "@/hooks/drivers/useDriverAccess";
import { useDriverHours } from "@/hooks/drivers/useDriverHours";
import { useDriverReadiness } from "@/hooks/drivers/useDriverReadiness";
import { useDriverTrips } from "@/hooks/drivers/useDriverTrips";
import { ApiHttpError } from "@/lib/httpError";
import type { ApiError } from "@/types/api.types";
import type { DriverDirectoryItem } from "@/types/drivers/driver-profile.types";
import type { DriverRecordAction } from "@/types/drivers/driverRecordAction.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { driverName } from "@/utils/drivers/driverDisplay";
import { telHref } from "@/utils/formatters/phone";
import { isStatus } from "@/utils/status/statusMatch";
import { statusTone } from "@/utils/status/statusTone";

const DriverProfile = ({ driver }: { driver: DriverDirectoryItem }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const [action, setAction] = useState<DriverRecordAction>();
  const { canEdit, canViewAttendance, canViewHr } = useDriverAccess();
  const readiness = useDriverReadiness(driver.id);
  const trips = useDriverTrips(driver.id);
  const hours = useDriverHours(driver.id, canViewAttendance);

  const phone = driver.phoneNumber?.trim();
  const availability = readiness.data?.status?.availability;
  const shared = { driverId: driver.id, onAction: setAction };
  const views = {
    overview: <DriverOverviewTab hours={hours} onAction={setAction} readiness={readiness} trips={trips} />,
    personal: <DriverPersonalTab driver={driver} onAction={setAction} trips={trips} />,
    papers: <DriverPapersTab {...shared} />,
    trips: <DriverTripsTab trips={trips} />,
    ...(canViewAttendance
      ? {
          attendance: (
            <DriverAttendanceTab
              canEdit={canEdit}
              driverId={driver.id}
              hours={hours}
              leaveDays={readiness.data?.status?.leaveBalanceDays}
            />
          ),
        }
      : {}),
    safety: <DriverSafetyTab {...shared} />,
    ...(canViewHr ? { payroll: <DriverPayrollTab driver={driver} driverId={driver.id} /> } : {}),
  };
  const requested = search.get("tab") ?? "";
  const activeTab = (requested in views ? requested : "overview") as keyof typeof views;

  return (
    <main className="resource-list-page" data-testid="driver-profile-page">
      <PageHeader
        breadcrumb={[
          t("navigation.zones.fleet"),
          <Link key="drivers" to={routes.resources.drivers.list}>{t("navigation.items.drivers")}</Link>,
          driverName(driver),
        ]}
        extra={
          <Flex gap={8} wrap>
            {phone ? <Button href={telHref(phone)} icon={<PhoneOutlined />}>{t("driverProfile.call")}</Button> : null}
            {canEdit ? (
              <LinkButton icon={<EditOutlined />} to={recordPath(routes.resources.drivers.edit, driver.id)}>
                {t("driverProfile.editDriver")}
              </LinkButton>
            ) : null}
            <DriverTripButton assigned={trips.assigned} readiness={readiness} />
          </Flex>
        }
        onBack={() => navigate(routes.resources.drivers.list)}
        showTitle
        summary={
          isStatus(driver.status, "ACTIVE")
            ? undefined
            : t(`drivers.status.${driver.status.toUpperCase()}`, { defaultValue: driver.status })
        }
        tag={
          availability ? (
            <StatusTag label={t(`drivers.availability.${availability}`)} tone={statusTone(availability, "drivers")} />
          ) : null
        }
        title={driverName(driver)}
      />
      {activeTab === "overview" ? <DriverPaperAlerts readiness={readiness} /> : null}
      <DriverSummaryCard
        activeTab={activeTab}
        driver={driver}
        onTabChange={(tab) => setSearch(tab === "overview" ? {} : { tab }, { replace: true })}
        readiness={readiness}
        tabs={Object.keys(views).map((key) => ({ key, label: t(`driverProfile.tabs.${key}`) }))}
        trips={trips}
      />
      {views[activeTab]}
      <DriverRecordDialog action={action} driverId={driver.id} onClose={() => setAction(undefined)} />
    </main>
  );
};

export const DriverDetailPage = () => {
  const { t } = useTranslation();
  // `/drivers/:id` không phải địa chỉ chuẩn của resource nên Refine không tự đọc được id.
  const { id } = useParams<{ id: string }>();
  const { queryResult } = useShow<DriverDirectoryItem, ApiError>({ errorNotification: false, id, resource: "drivers" });
  const { data, error, isError, isFetching, refetch } = queryResult;
  const driver = data?.data;

  if (driver) return <DriverProfile driver={driver} key={driver.id} />;
  if (!isError) {
    return (
      <Card>
        <Skeleton active avatar={{ size: 64 }} paragraph={{ rows: 8 }} />
      </Card>
    );
  }
  const status = error instanceof ApiHttpError ? error.statusCode : undefined;
  if (status === 403) return <ForbiddenState />;
  if (status === 404) return <NotFoundState />;
  return (
    <QueryErrorState
      description={apiErrorText(error, t, t("crud.loadError"))}
      onRetry={() => void refetch()}
      retrying={isFetching}
    />
  );
};
