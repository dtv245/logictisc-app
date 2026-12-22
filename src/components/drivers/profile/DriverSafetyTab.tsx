import { Alert } from "antd";

import { DriverProfileSection } from "@/components/drivers/profile/DriverProfileSection";
import { driverProfileSections } from "@/components/drivers/profile/driverProfileSections";
import styles from "@/components/drivers/profile/DriverDetailPage.module.css";

const accidents = driverProfileSections.find((section) => section.key === "accidents");
const violations = driverProfileSections.find((section) => section.key === "violations");

export function DriverSafetyTab({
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
        message="Sự kiện hành vi lái xe và báo cáo kiểm tra DVIR sẽ hiển thị khi API hồ sơ tài xế hỗ trợ."
        showIcon
        type="info"
      />
      {accidents ? (
        <section className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Báo cáo sự cố & Tai nạn</h2>
              <p className={styles.sectionSubtitle}>
                Lịch sử sự cố trên đường, mức độ thiệt hại và hồ sơ bảo hiểm
              </p>
            </div>
          </div>
          <div className={styles.sectionBody}>
            <DriverProfileSection
              canEdit={canEdit}
              definition={accidents}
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
              <h2 className={styles.sectionTitle}>Vi phạm an toàn</h2>
              <p className={styles.sectionSubtitle}>
                Các lỗi vi phạm ghi nhận và tình trạng khắc phục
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
