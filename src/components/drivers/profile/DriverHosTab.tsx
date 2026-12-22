import { Alert } from "antd";

import { DriverProfileSection } from "@/components/drivers/profile/DriverProfileSection";
import { driverProfileSections } from "@/components/drivers/profile/driverProfileSections";
import styles from "@/components/drivers/profile/DriverDetailPage.module.css";

const operationalStatus = driverProfileSections.find(
  (section) => section.key === "operational-status",
);
const violations = driverProfileSections.find(
  (section) => section.key === "violations",
);

export function DriverHosTab({
  driverId,
  canEdit,
  isAdmin,
}: {
  driverId: string;
  canEdit: boolean;
  isAdmin: boolean;
}) {
  return (
    <div className={styles.tabStack}>
      <Alert
        message="Backend hiện chưa cung cấp duty status, thời gian lái còn lại hoặc bộ đếm nghỉ bắt buộc; hệ thống không hiển thị số liệu HOS ước tính."
        showIcon
        type="warning"
      />
      {operationalStatus ? (
        <section className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Trạng thái vận hành</h2>
              <p className={styles.sectionSubtitle}>
                Tình trạng sẵn sàng nhận chuyến và lịch sử cập nhật ca làm việc
              </p>
            </div>
          </div>
          <div className={styles.sectionBody}>
            <DriverProfileSection
              canEdit={canEdit}
              definition={operationalStatus}
              driverId={driverId}
              isAdmin={isAdmin}
            />
          </div>
        </section>
      ) : null}
      {violations ? (
        <section className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Vi phạm tài xế</h2>
              <p className={styles.sectionSubtitle}>
                Ghi nhận vi phạm giao thông, nội quy và trạng thái xử lý
              </p>
            </div>
          </div>
          <div className={styles.sectionBody}>
            <DriverProfileSection
              canEdit={canEdit}
              definition={violations}
              driverId={driverId}
              isAdmin={isAdmin}
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}
