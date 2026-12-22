import { useCallback, useState } from "react";
import { Avatar, Badge, Button, Tag, Tooltip, theme } from "antd";
import {
  CheckOutlined,
  CopyOutlined,
  EditOutlined,
  FileProtectOutlined,
  IdcardOutlined,
  MailOutlined,
  MedicineBoxOutlined,
  PhoneOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";

import type {
  DriverDirectoryItem,
  DriverProfileSummaryView,
} from "@/types/drivers/driver-profile.types";
import {
  formatComplianceStatus,
  formatDriverRole,
  formatDriverTenure,
  getDriverStatusMeta,
  type ComplianceDisplayMeta,
} from "@/utils/drivers/driverDetailFormatters";
import styles from "@/components/drivers/profile/DriverDetailPage.module.css";

const getInitials = (driver: DriverDirectoryItem): string =>
  `${driver.firstName.trim().charAt(0)}${driver.lastName.trim().charAt(0)}`
    .trim()
    .toLocaleUpperCase() || "?";

const getColorIndex = (name: string): number => {
  const hash = [...name].reduce(
    (value, character) => ((value * 31) + character.charCodeAt(0)) | 0,
    7,
  );
  return Math.abs(hash) % 6;
};

const complianceIconClass = (tone: ComplianceDisplayMeta["tone"]): string => {
  if (tone === "success") return `${styles.kpiIcon} ${styles.kpiIconGreen}`;
  if (tone === "warning") return `${styles.kpiIcon} ${styles.kpiIconAmber}`;
  if (tone === "error") return `${styles.kpiIcon} ${styles.kpiIconRed}`;
  return `${styles.kpiIcon} ${styles.kpiIconNeutral}`;
};

export interface DriverHeaderProps {
  driver: DriverDirectoryItem;
  summary?: DriverProfileSummaryView;
  canEdit?: boolean;
  onEdit: () => void;
  joinedDateLabel?: string;
}

export function DriverHeader({
  driver,
  summary,
  canEdit = true,
  onEdit,
  joinedDateLabel,
}: DriverHeaderProps) {
  const { token } = theme.useToken();
  const [copiedKey, setCopiedKey] = useState<"id" | "phone" | null>(null);

  const handleCopy = useCallback((key: "id" | "phone", value: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(value);
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current));
    }, 1800);
  }, []);

  const name = `${driver.firstName} ${driver.lastName}`.trim() || "Tài xế";
  const avatarColors = [
    token.colorPrimary,
    token.colorInfo,
    token.colorSuccess,
    token.colorWarning,
    token.colorError,
    token.colorLink,
  ];
  const avatarColor = avatarColors[getColorIndex(name)];
  const statusMeta = getDriverStatusMeta(driver.status);
  const roleLabel = formatDriverRole(driver.roleName);
  const tenureText = formatDriverTenure(driver.joinedDate);
  const shortId = driver.id ? driver.id.slice(0, 8) : null;
  const isOnlineTone = ["ACTIVE", "AVAILABLE", "ON_TRIP"].includes(
    driver.status.trim().toUpperCase(),
  );

  const metaParts: string[] = [];
  if (tenureText) metaParts.push(`Thâm niên: ${tenureText}`);
  if (joinedDateLabel && joinedDateLabel !== "—") {
    metaParts.push(`Ngày vào làm: ${joinedDateLabel}`);
  }

  const licenseCompliance = formatComplianceStatus(summary?.license);
  const healthCompliance = formatComplianceStatus(summary?.healthCheck);
  const contractCompliance = formatComplianceStatus(summary?.contract);
  const safetyIncidents = summary
    ? summary.counts.violations + summary.counts.accidents
    : null;

  return (
    <section className={styles.heroCard} aria-label="Tổng quan tài xế">
      <div className={styles.heroMain}>
        <div className={styles.heroIdentity}>
          <Badge
            color={isOnlineTone ? statusMeta.dotColor : "#94a3b8"}
            dot
            offset={[-6, 66]}
          >
            <Avatar
              size={76}
              style={{
                backgroundColor: avatarColor,
                flex: "none",
                fontSize: 25,
                fontWeight: 700,
              }}
            >
              {getInitials(driver)}
            </Avatar>
          </Badge>

          <div className={styles.heroInfo}>
            <div className={styles.heroBadgeRow}>
              <Tag className={styles.statusPill} color={statusMeta.tagColor}>
                <span
                  aria-hidden="true"
                  className={styles.statusDot}
                  style={{ backgroundColor: statusMeta.dotColor }}
                />
                {statusMeta.label}
              </Tag>

              <Tag className={styles.roleTag} color="blue">
                {roleLabel}
              </Tag>

              {shortId ? (
                <span className={styles.idPill} title={driver.id}>
                  <span>#{shortId}</span>
                  <Tooltip
                    title={
                      copiedKey === "id" ? "Đã sao chép mã tài xế" : "Sao chép mã tài xế"
                    }
                  >
                    <Button
                      aria-label="Sao chép mã tài xế"
                      className={styles.copyBtn}
                      icon={copiedKey === "id" ? <CheckOutlined /> : <CopyOutlined />}
                      onClick={() => handleCopy("id", driver.id)}
                      size="small"
                      type="text"
                    />
                  </Tooltip>
                </span>
              ) : null}
            </div>

            <h1 className={styles.heroTitle}>{name}</h1>

            {metaParts.length > 0 ? (
              <div className={styles.heroSubtitle}>{metaParts.join("  ·  ")}</div>
            ) : null}

            <div className={styles.heroContactRow}>
              <span className={styles.contactItem}>
                <MailOutlined aria-hidden="true" />
                {driver.email ? (
                  <a className={styles.contactLink} href={`mailto:${driver.email}`}>
                    {driver.email}
                  </a>
                ) : (
                  <span className={styles.specMuted}>Chưa có email</span>
                )}
              </span>

              <span className={styles.contactItem}>
                <PhoneOutlined aria-hidden="true" />
                {driver.phoneNumber ? (
                  <>
                    <span className={styles.monoValue}>{driver.phoneNumber}</span>
                    <Tooltip
                      title={
                        copiedKey === "phone"
                          ? "Đã sao chép số điện thoại"
                          : "Sao chép số điện thoại"
                      }
                    >
                      <Button
                        aria-label="Sao chép số điện thoại"
                        className={styles.copyBtn}
                        icon={
                          copiedKey === "phone" ? <CheckOutlined /> : <CopyOutlined />
                        }
                        onClick={() => handleCopy("phone", driver.phoneNumber!)}
                        size="small"
                        type="text"
                      />
                    </Tooltip>
                  </>
                ) : (
                  <span className={styles.specMuted}>Chưa có số điện thoại</span>
                )}
              </span>
            </div>
          </div>
        </div>

        {canEdit ? (
          <Button icon={<EditOutlined />} onClick={onEdit} type="primary">
            Chỉnh sửa
          </Button>
        ) : null}
      </div>

      {/* Dải 4 chỉ số tuân thủ & an toàn nhanh */}
      {summary ? (
        <div className={styles.kpiGrid}>
          <div className={styles.kpiItem}>
            <span
              aria-hidden="true"
              className={complianceIconClass(licenseCompliance.tone)}
            >
              <IdcardOutlined />
            </span>
            <div className={styles.kpiBody}>
              <div className={styles.kpiLabel}>Bằng lái xe</div>
              <div className={styles.kpiValue}>{licenseCompliance.label}</div>
              <div className={styles.kpiSubtext}>
                {summary.counts.licenses} bản ghi · {summary.counts.certifications} chứng chỉ
              </div>
            </div>
          </div>

          <div className={styles.kpiItem}>
            <span
              aria-hidden="true"
              className={complianceIconClass(healthCompliance.tone)}
            >
              <MedicineBoxOutlined />
            </span>
            <div className={styles.kpiBody}>
              <div className={styles.kpiLabel}>Khám sức khỏe</div>
              <div className={styles.kpiValue}>{healthCompliance.label}</div>
              <div className={styles.kpiSubtext}>
                {summary.counts.healthChecks} đợt kiểm tra
              </div>
            </div>
          </div>

          <div className={styles.kpiItem}>
            <span
              aria-hidden="true"
              className={complianceIconClass(contractCompliance.tone)}
            >
              <FileProtectOutlined />
            </span>
            <div className={styles.kpiBody}>
              <div className={styles.kpiLabel}>Hợp đồng lao động</div>
              <div className={styles.kpiValue}>{contractCompliance.label}</div>
              <div className={styles.kpiSubtext}>
                {summary.counts.contracts} hợp đồng · {summary.counts.documents} tài liệu
              </div>
            </div>
          </div>

          <div className={styles.kpiItem}>
            <span
              aria-hidden="true"
              className={
                safetyIncidents && safetyIncidents > 0
                  ? `${styles.kpiIcon} ${styles.kpiIconRed}`
                  : `${styles.kpiIcon} ${styles.kpiIconGreen}`
              }
            >
              <SafetyCertificateOutlined />
            </span>
            <div className={styles.kpiBody}>
              <div className={styles.kpiLabel}>Hồ sơ an toàn</div>
              <div className={styles.kpiValue}>
                {safetyIncidents === 0 ? "An toàn tốt" : `${safetyIncidents} sự việc`}
              </div>
              <div className={styles.kpiSubtext}>
                {summary.counts.violations} vi phạm · {summary.counts.accidents} sự cố
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
