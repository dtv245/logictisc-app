import { useCallback, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeftOutlined,
  CarOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  FieldTimeOutlined,
  IdcardOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Alert, Button, Empty, Result, Skeleton, Tabs, Tag } from "antd";
import { useTranslation } from "react-i18next";

import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useDriver } from "@/hooks/drivers/useDriver";
import { useDriverProfileRequest } from "@/hooks/drivers/useDriverProfileRequest";
import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { DriverHeader } from "@/components/drivers/profile/DriverHeader";
import { DriverOverviewTab } from "@/components/drivers/profile/DriverOverviewTab";
import { DriverLicenseTab } from "@/components/drivers/profile/DriverLicenseTab";
import { DriverHosTab } from "@/components/drivers/profile/DriverHosTab";
import { DriverTripsTab } from "@/components/drivers/profile/DriverTripsTab";
import { DriverSafetyTab } from "@/components/drivers/profile/DriverSafetyTab";
import { DriverAttendanceTab } from "@/components/drivers/attendance/DriverAttendanceTab";
import "@/components/drivers/profile/ShipmentDetail.scss";
import { routes } from "@/constants/routes";
import { ApiHttpError } from "@/lib/httpError";
import {
  daysUntil,
  formatSalaryType,
  getExpiryTagColor,
} from "@/utils/drivers/driverDetailFormatters";
import type { DriverProfileSummaryView } from "@/types/drivers/driver-profile.types";

import { rolesCan } from "@/providers/access-control-provider/roleMatrix";
import styles from "@/components/drivers/profile/DriverDetailPage.module.css";


const getErrorStatus = (error: unknown): number | undefined =>
  error instanceof ApiHttpError ? error.statusCode : undefined;

const formatSalaryAmount = (
  amount: number | string | null | undefined,
  currency: string | null | undefined,
): string | null => {
  if (amount === null || amount === undefined || amount === "") return null;
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return null;
  const formatted = new Intl.NumberFormat("vi-VN").format(numeric);
  return currency?.trim() ? `${formatted} ${currency.trim().toUpperCase()}` : formatted;
};

export function DriverDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const user = useCurrentUser();
  const driver = useDriver(id);
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(() => {
    const requestedTab = searchParams.get("tab");
    return requestedTab === "attendance" || requestedTab === "trips" ? requestedTab : "overview";
  });
  const canRead = rolesCan(user.data?.roles, "drivers", "show");
  const canEdit = rolesCan(user.data?.roles, "drivers", "edit");
  const isAdmin = rolesCan(user.data?.roles, "drivers", "DRIVER_FULL_PROFILE_VIEW");
  const canViewPayroll = rolesCan(user.data?.roles, "drivers", "DRIVER_PAYROLL_PROFILE_VIEW");
  const loadSummary = useCallback(
    (signal: AbortSignal) =>
      id
        ? driverProfileApi.getSummary(id, signal)
        : Promise.reject(new Error("DRIVER_ID_REQUIRED")),
    [id],
  );
  const summary = useDriverProfileRequest<DriverProfileSummaryView>(
    loadSummary,
    canRead && Boolean(id),
  );

  if (user.isLoading || driver.isLoading) {
    return (
      <main className={styles.page}>
        <div className={styles.container}>
          <div className={styles.heroCard} style={{ padding: 24 }}>
            <Skeleton active avatar={{ size: 76 }} paragraph={{ rows: 3 }} />
          </div>
          <div className={styles.tabsPanel} style={{ padding: 24 }}>
            <Skeleton active paragraph={{ rows: 6 }} />
          </div>
        </div>
      </main>
    );
  }

  if (!id || getErrorStatus(driver.error) === 404) {
    return (
      <main className={styles.page}>
        <div className={styles.container}>
          <Result
            status="404"
            title="Không tìm thấy tài xế"
            extra={
              <Button onClick={() => navigate(routes.resources.drivers.list)} type="primary">
                Về danh sách tài xế
              </Button>
            }
          />
        </div>
      </main>
    );
  }

  if (!canRead) {
    return (
      <main className={styles.page}>
        <div className={styles.container}>
          <Result status="403" title="Bạn không có quyền xem hồ sơ tài xế" />
        </div>
      </main>
    );
  }

  if (driver.error) {
    return (
      <main className={styles.page}>
        <div className={styles.container}>
          <Result
            status="error"
            title="Không tải được hồ sơ tài xế"
            subTitle={driver.error instanceof Error ? driver.error.message : undefined}
            extra={<Button onClick={driver.reload}>Thử lại</Button>}
          />
        </div>
      </main>
    );
  }

  if (!driver.data) {
    return (
      <main className={styles.page}>
        <div className={styles.container}>
          <Empty description="Không có dữ liệu tài xế." />
        </div>
      </main>
    );
  }

  const fullName = `${driver.data.firstName} ${driver.data.lastName}`.trim() || "Chi tiết tài xế";
  const expiryAlerts = (summary.data?.upcomingExpirations ?? []).filter((item) => {
    const remaining = daysUntil(item.expiryDate);
    return remaining !== null && remaining <= 30;
  });
  const expired = expiryAlerts.some((item) => item.daysUntilExpiry < 0);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const joinedDate = driver.data.joinedDate ? new Date(driver.data.joinedDate) : undefined;
  const joinedDateLabel =
    joinedDate && Number.isFinite(joinedDate.getTime())
      ? new Intl.DateTimeFormat(i18n.language, {
          dateStyle: "medium",
          timeZone: timezone,
        }).format(joinedDate)
      : "—";

  const licenseDocsCount = summary.data
    ? summary.data.counts.licenses +
      summary.data.counts.healthChecks +
      summary.data.counts.certifications
    : null;
  const safetyCount = summary.data
    ? summary.data.counts.violations + summary.data.counts.accidents
    : null;
  const formattedSalaryAmount = formatSalaryAmount(
    driver.data.salaryAmount,
    driver.data.salaryCurrency,
  );

  const tabItems = [
    {
      key: "overview",
      label: (
        <span className={styles.tabLabel}>
          <UserOutlined />
          <span>Tổng quan</span>
        </span>
      ),
      children: (
        <DriverOverviewTab
          canEdit={canEdit}
          canViewPayroll={canViewPayroll}
          driver={driver.data}
          driverId={id}
          isAdmin={isAdmin}
          summary={summary.data}
        />
      ),
    },
    {
      key: "licenses",
      label: (
        <span className={styles.tabLabel}>
          <IdcardOutlined />
          <span>Bằng lái & giấy tờ</span>
          {licenseDocsCount !== null ? (
            <span className={styles.tabCount}>{licenseDocsCount}</span>
          ) : null}
        </span>
      ),
      children: (
        <DriverLicenseTab canEdit={canEdit} driverId={id} isAdmin={isAdmin} />
      ),
    },
    {
      key: "hos",
      label: (
        <span className={styles.tabLabel}>
          <ClockCircleOutlined />
          <span>Giờ làm việc (HOS)</span>
        </span>
      ),
      children: <DriverHosTab canEdit={canEdit} driverId={id} isAdmin={isAdmin} />,
    },
    {
      key: "attendance",
      label: (
        <span className={styles.tabLabel}>
          <FieldTimeOutlined />
          <span>{t("driverAttendance.tabTitle")}</span>
        </span>
      ),
      children: <DriverAttendanceTab canManage={canEdit} driverId={id} />,
    },
    {
      key: "trips",
      label: (
        <span className={styles.tabLabel}>
          <CarOutlined />
          <span>Chuyến đi</span>
        </span>
      ),
      children: <DriverTripsTab driverId={id} />,
    },
    {
      key: "safety",
      label: (
        <span className={styles.tabLabel}>
          <SafetyCertificateOutlined />
          <span>An toàn</span>
          {safetyCount !== null ? (
            <span
              className={`${styles.tabCount} ${
                safetyCount > 0 ? styles.tabCountDanger : ""
              }`}
            >
              {safetyCount}
            </span>
          ) : null}
        </span>
      ),
      children: <DriverSafetyTab canEdit={canEdit} driverId={id} isAdmin={isAdmin} />,
    },
    ...(canViewPayroll
      ? [
          {
            key: "payroll",
            label: (
              <span className={styles.tabLabel}>
                <DollarOutlined />
                <span>Lương</span>
              </span>
            ),
            children: (
              <div className={styles.tabStack}>
                <section className={styles.sectionCard}>
                  <div className={styles.sectionHeader}>
                    <div>
                      <h2 className={styles.sectionTitle}>Chế độ & Hình thức lương</h2>
                      <p className={styles.sectionSubtitle}>
                        Thông tin định mức lương đang áp dụng trong hồ sơ nhân sự
                      </p>
                    </div>
                  </div>
                  <div className={styles.sectionBody}>
                    <div className={styles.specGrid}>
                      <div className={`${styles.specCell} ${styles.specCellNoBorder}`}>
                        <span className={styles.specLabel}>Hình thức tính lương</span>
                        <span className={styles.specValue}>
                          {formatSalaryType(driver.data.salaryType)}
                        </span>
                      </div>
                      <div className={`${styles.specCell} ${styles.specCellNoBorder}`}>
                        <span className={styles.specLabel}>Mức lương định mức</span>
                        <span className={`${styles.specValue} ${styles.monoValue}`}>
                          {formattedSalaryAmount ?? (
                            <span className={styles.specMuted}>Chưa cập nhật</span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </section>
                <Alert
                  message="API lịch sử quyết toán theo tài xế chưa được cung cấp; hệ thống không hiển thị số liệu ước tính."
                  showIcon
                  type="info"
                />
              </div>
            ),
          },
        ]
      : []),
  ];

  const handleRefresh = () => {
    driver.reload();
    summary.reload();
  };

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        {/* Thanh điều hướng & làm mới */}
        <header className={styles.topBar}>
          <div className={styles.topBarLeft}>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate(routes.resources.drivers.list)}
            >
              Danh sách tài xế
            </Button>
            <nav aria-label="Đường dẫn" className={styles.breadcrumb}>
              <Link className={styles.breadcrumbLink} to={routes.resources.drivers.list}>
                Tài xế
              </Link>
              <span aria-hidden="true">/</span>
              <span className={styles.breadcrumbCurrent}>{fullName}</span>
            </nav>
          </div>

          <div className={styles.topBarActions}>
            <Button
              icon={<ReloadOutlined />}
              loading={summary.loading}
              onClick={handleRefresh}
            >
              Làm mới
            </Button>
          </div>
        </header>

        {/* Khối Hero tổng quan tài xế + 4 KPI tuân thủ */}
        <DriverHeader
          canEdit={canEdit}
          driver={driver.data}
          joinedDateLabel={joinedDateLabel}
          onEdit={() =>
            navigate(routes.resources.drivers.edit.replace(":id", encodeURIComponent(id)))
          }
          summary={summary.data}
        />

        {summary.loading ? (
          <div className={styles.heroCard} style={{ padding: 20 }}>
            <Skeleton active paragraph={{ rows: 1 }} />
          </div>
        ) : null}

        {summary.error ? (
          <Alert
            description={summary.error instanceof Error ? summary.error.message : undefined}
            message="Một số dữ liệu tổng hợp hồ sơ chưa tải được."
            showIcon
            type="warning"
          />
        ) : null}

        {expiryAlerts.length > 0 ? (
          <Alert
            action={
              <Button onClick={() => setActiveTab("licenses")} size="small">
                Kiểm tra giấy tờ
              </Button>
            }
            description={
              <div className={styles.expiryAlertList}>
                {expiryAlerts.map((item) => {
                  const formattedDate = new Intl.DateTimeFormat(i18n.language, {
                    dateStyle: "short",
                    timeZone: timezone,
                  }).format(new Date(item.expiryDate));
                  const daysLabel =
                    item.daysUntilExpiry < 0
                      ? `Quá hạn ${Math.abs(item.daysUntilExpiry)} ngày`
                      : item.daysUntilExpiry === 0
                        ? "Hết hạn hôm nay"
                        : `Còn ${item.daysUntilExpiry} ngày`;
                  return (
                    <span
                      className={styles.expiryChip}
                      key={`${item.type}-${item.itemId}`}
                    >
                      <strong>{item.itemName}</strong>
                      <Tag
                        color={getExpiryTagColor(item.expiryStatus)}
                        style={{ margin: 0 }}
                      >
                        {formattedDate} · {daysLabel}
                      </Tag>
                    </span>
                  );
                })}
              </div>
            }
            message={
              expired
                ? "Có giấy tờ đã hết hạn cần xử lý ngay"
                : "Giấy tờ sắp hết hạn trong 30 ngày tới"
            }
            showIcon
            type={expired ? "error" : "warning"}
          />
        ) : null}

        {/* Không gian làm việc theo tab */}
        <section className={styles.tabsPanel}>
          <Tabs
            activeKey={activeTab}
            className="shipment-tabs-modern"
            destroyOnHidden
            items={tabItems}
            onChange={setActiveTab}
          />
        </section>
      </div>
    </main>
  );
}
