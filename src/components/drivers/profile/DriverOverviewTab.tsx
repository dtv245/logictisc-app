import { useCallback, useState } from "react";
import { Alert, Button, Tooltip, Typography } from "antd";
import { CheckOutlined, CopyOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import type {
  DriverDirectoryItem,
  DriverProfileSummaryView,
} from "@/types/drivers/driver-profile.types";
import { DriverProfileSection } from "@/components/drivers/profile/DriverProfileSection";
import { driverProfileSections } from "@/components/drivers/profile/driverProfileSections";
import {
  formatDriverRole,
  formatSalaryType,
} from "@/utils/drivers/driverDetailFormatters";
import styles from "@/components/drivers/profile/DriverDetailPage.module.css";

const profileSection = driverProfileSections.find((section) => section.key === "profile");

export interface DriverOverviewTabProps {
  driverId: string;
  driver: DriverDirectoryItem;
  summary?: DriverProfileSummaryView;
  canEdit: boolean;
  isAdmin: boolean;
  canViewPayroll: boolean;
}

export function DriverOverviewTab({
  driverId,
  driver,
  summary,
  canEdit,
  isAdmin,
  canViewPayroll,
}: DriverOverviewTabProps) {
  const { i18n } = useTranslation();
  const [copiedId, setCopiedId] = useState(false);

  const handleCopyId = useCallback(() => {
    if (!driver.id) return;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(driver.id);
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  }, [driver.id]);

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const parsedJoinedDate = driver.joinedDate ? new Date(driver.joinedDate) : undefined;
  const joinedDate =
    parsedJoinedDate && Number.isFinite(parsedJoinedDate.getTime())
      ? new Intl.DateTimeFormat(i18n.language, {
          dateStyle: "medium",
          timeZone: timezone,
        }).format(parsedJoinedDate)
      : null;

  const fullAddress = [
    driver.addressLine1,
    driver.addressLine2,
    driver.addressCity,
    driver.addressState,
    driver.addressZipCode,
    driver.addressCountry,
  ]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(", ");

  const countItems = summary
    ? [
        { key: "personalProfiles", label: "Hồ sơ cá nhân", value: summary.counts.personalProfiles, alert: false },
        { key: "licenses", label: "Bằng lái", value: summary.counts.licenses, alert: false },
        { key: "healthChecks", label: "Khám sức khỏe", value: summary.counts.healthChecks, alert: false },
        { key: "certifications", label: "Chứng chỉ", value: summary.counts.certifications, alert: false },
        { key: "contracts", label: "Hợp đồng", value: summary.counts.contracts, alert: false },
        { key: "documents", label: "Tài liệu", value: summary.counts.documents, alert: false },
        { key: "violations", label: "Vi phạm", value: summary.counts.violations, alert: summary.counts.violations > 0 },
        { key: "accidents", label: "Sự cố", value: summary.counts.accidents, alert: summary.counts.accidents > 0 },
      ]
    : [];

  return (
    <div className={styles.tabStack}>
      <div className={styles.overviewGrid}>
        {/* Cột trái: Thông tin cơ bản & liên hệ */}
        <section className={styles.sectionCard} aria-labelledby="driver-basic-info-heading">
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle} id="driver-basic-info-heading">
                Thông tin cơ bản & Liên hệ
              </h2>
              <p className={styles.sectionSubtitle}>
                Định danh nhân sự, thông tin liên lạc và địa chỉ cư trú
              </p>
            </div>
          </div>

          <div className={styles.sectionBody}>
            <div className={styles.specGrid}>
              <div className={styles.specCell}>
                <span className={styles.specLabel}>Mã tài xế</span>
                <span className={`${styles.specValue} ${styles.monoValue}`}>
                  <span>{driver.id || "—"}</span>
                  {driver.id ? (
                    <Tooltip title={copiedId ? "Đã sao chép" : "Sao chép mã tài xế"}>
                      <Button
                        aria-label="Sao chép mã định danh tài xế"
                        className={styles.copyBtn}
                        icon={copiedId ? <CheckOutlined /> : <CopyOutlined />}
                        onClick={handleCopyId}
                        size="small"
                        type="text"
                      />
                    </Tooltip>
                  ) : null}
                </span>
              </div>

              <div className={styles.specCell}>
                <span className={styles.specLabel}>Vai trò</span>
                <span className={styles.specValue}>
                  {formatDriverRole(driver.roleName)}
                </span>
              </div>

              <div className={styles.specCell}>
                <span className={styles.specLabel}>Email liên hệ</span>
                <span className={styles.specValue}>
                  {driver.email ? (
                    <a className={styles.contactLink} href={`mailto:${driver.email}`}>
                      {driver.email}
                    </a>
                  ) : (
                    <span className={styles.specMuted}>Chưa cập nhật</span>
                  )}
                </span>
              </div>

              <div className={styles.specCell}>
                <span className={styles.specLabel}>Số điện thoại</span>
                <span className={`${styles.specValue} ${styles.monoValue}`}>
                  {driver.phoneNumber || (
                    <span className={styles.specMuted}>Chưa cập nhật</span>
                  )}
                </span>
              </div>

              <div className={styles.specCell}>
                <span className={styles.specLabel}>Ngày vào làm</span>
                <span className={styles.specValue}>
                  {joinedDate ?? <span className={styles.specMuted}>Chưa cập nhật</span>}
                </span>
              </div>

              {canViewPayroll ? (
                <div className={styles.specCell}>
                  <span className={styles.specLabel}>Hình thức lương</span>
                  <span className={styles.specValue}>
                    {formatSalaryType(driver.salaryType)}
                  </span>
                </div>
              ) : null}

              <div
                className={`${styles.specCell} ${styles.specCellFull} ${styles.specCellNoBorder}`}
              >
                <span className={styles.specLabel}>Địa chỉ liên hệ</span>
                <span className={styles.specValue}>
                  {fullAddress || (
                    <span className={styles.specMuted}>Chưa cập nhật địa chỉ</span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Cột phải: Thống kê hồ sơ gọn gàng */}
        <section className={styles.sectionCard} aria-labelledby="driver-counts-heading">
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle} id="driver-counts-heading">
                Tổng hợp hồ sơ
              </h2>
              <p className={styles.sectionSubtitle}>
                Số lượng giấy tờ, hợp đồng và bản ghi an toàn đã lưu
              </p>
            </div>
          </div>

          <div className={styles.sectionBody}>
            {summary ? (
              <div className={styles.countsGrid}>
                {countItems.map((item) => (
                  <div
                    className={`${styles.countTile} ${
                      item.alert ? styles.countTileAlert : ""
                    }`}
                    key={item.key}
                  >
                    <span className={styles.countTileLabel}>{item.label}</span>
                    <span
                      className={`${styles.countTileValue} ${
                        item.alert ? styles.countTileValueAlert : ""
                      }`}
                    >
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <Alert
                message="Chưa có số liệu tổng hợp từ máy chủ."
                showIcon
                type="info"
              />
            )}
          </div>
        </section>
      </div>

      {/* Khối hồ sơ cá nhân bổ sung */}
      <section className={styles.sectionCard} aria-labelledby="driver-extra-profile-heading">
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionTitle} id="driver-extra-profile-heading">
              Hồ sơ bổ sung
            </h2>
            <p className={styles.sectionSubtitle}>
              Thông tin CCCD, hộ khẩu, mã số thuế và chi tiết nhân thân
            </p>
          </div>
        </div>
        <div className={styles.sectionBody}>
          {profileSection ? (
            <DriverProfileSection
              canEdit={canEdit}
              definition={profileSection}
              driverId={driverId}
              isAdmin={isAdmin}
            />
          ) : (
            <Typography.Text type="secondary">Chưa có dữ liệu hồ sơ.</Typography.Text>
          )}
        </div>
      </section>
    </div>
  );
}
