import { Alert } from "antd";

import { DriverProfileSection } from "@/components/drivers/profile/DriverProfileSection";
import { driverProfileSections } from "@/components/drivers/profile/driverProfileSections";
import styles from "@/components/drivers/profile/DriverDetailPage.module.css";

const SECTION_META: Record<string, { title: string; subtitle: string }> = {
  licenses: {
    title: "Bằng lái xe",
    subtitle: "Hạng bằng, nơi cấp, ngày hết hạn và điểm giấy phép",
  },
  "health-checks": {
    title: "Giấy khám sức khỏe",
    subtitle: "Kết luận khám định kỳ và hạn hiệu lực y tế",
  },
  certifications: {
    title: "Chứng chỉ nghề nghiệp",
    subtitle: "Chứng chỉ vận tải, an toàn và hàng hóa đặc biệt",
  },
};

const sections = ["licenses", "health-checks", "certifications"]
  .map((key) => driverProfileSections.find((section) => section.key === key))
  .filter((section): section is NonNullable<typeof section> => Boolean(section));

export function DriverLicenseTab({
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
        message="Số bằng lái được ẩn bớt theo chính sách bảo mật dữ liệu nhạy cảm. Quản trị viên có thể xem chi tiết trong từng bản ghi."
        showIcon
        type="info"
      />
      {sections.map((section) => {
        const meta = SECTION_META[section.key];
        return (
          <section className={styles.sectionCard} key={section.key}>
            <div className={styles.sectionHeader}>
              <div>
                <h2 className={styles.sectionTitle}>{meta?.title ?? section.key}</h2>
                {meta?.subtitle ? (
                  <p className={styles.sectionSubtitle}>{meta.subtitle}</p>
                ) : null}
              </div>
            </div>
            <div className={styles.sectionBody}>
              <DriverProfileSection
                canEdit={canEdit}
                definition={section}
                driverId={driverId}
                isAdmin={isAdmin}
              />
            </div>
          </section>
        );
      })}
      <Alert
        message="Liên kết tải trực tiếp tài liệu đính kèm sẽ hiển thị khi API tài liệu theo hồ sơ tài xế được bổ sung."
        showIcon
        type="warning"
      />
    </div>
  );
}
