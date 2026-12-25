import { Alert } from "antd";

import type { DriverDirectoryItem } from "@/types/drivers/driver-profile.types";
import { formatSalaryType } from "@/utils/drivers/driverDetailFormatters";
import styles from "@/components/drivers/profile/DriverDetailPage.module.css";

interface DriverPayrollTabProps {
  salaryType: DriverDirectoryItem["salaryType"];
  formattedSalaryAmount: string | null;
}

/** Hình thức và mức lương định mức của tài xế. */
export const DriverPayrollTab = ({ salaryType, formattedSalaryAmount }: DriverPayrollTabProps) => (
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
              {formatSalaryType(salaryType)}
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
);
