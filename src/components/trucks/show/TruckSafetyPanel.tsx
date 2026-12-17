/** Tiêu chuẩn an toàn và thiết bị ADR của xe. */
import { Tag } from "antd";

import styles from "@/components/trucks/show/TruckShowPage.module.css";
import type { Truck } from "@/types/trucks/truck.types";

export interface TruckSafetyPanelProps {
  truck: Truck;
  adrClasses: string[];
}

export const TruckSafetyPanel = ({ truck, adrClasses }: TruckSafetyPanelProps) => {
  return (
    <section className={styles.panel} aria-labelledby="truck-safety-heading">
      <div className={styles.panelHeader}>
        <div className={styles.panelHeading}>
          <h2 className={styles.panelTitle} id="truck-safety-heading">
            Tiêu chuẩn an toàn & Thiết bị ADR
          </h2>
          <p className={styles.panelSubtitle}>
            Điều kiện vận chuyển hàng nguy hiểm và chứng chỉ thiết bị chuyên dụng
          </p>
        </div>
      </div>

      <div className={styles.panelBody}>
        <div className={styles.complianceGrid}>
          <div
            className={`${styles.complianceCard} ${
              truck.isHazmatPlacarded ? styles.complianceCardActiveWarn : ""
            }`}
          >
            <div className={styles.complianceTop}>
              <span className={styles.complianceTitle}>
                Biển cảnh báo nguy hiểm (Hazmat)
              </span>
              {truck.isHazmatPlacarded ? (
                <Tag color="warning" style={{ margin: 0 }}>
                  Có gắn biển
                </Tag>
              ) : (
                <Tag color="default" style={{ margin: 0 }}>
                  Không trang bị
                </Tag>
              )}
            </div>
            <p className={styles.complianceDesc}>
              {truck.isHazmatPlacarded
                ? "Phương tiện có khung gắn biển cảnh báo theo quy định vận chuyển hàng nguy hiểm."
                : "Phương tiện không trang bị khung gắn biển cảnh báo Hazmat."}
            </p>
          </div>

          <div
            className={`${styles.complianceCard} ${
              truck.adrEquipmentIsAdrCertified
                ? styles.complianceCardActiveSuccess
                : ""
            }`}
          >
            <div className={styles.complianceTop}>
              <span className={styles.complianceTitle}>
                Chứng chỉ thiết bị ADR
              </span>
              {truck.adrEquipmentIsAdrCertified ? (
                <Tag color="success" style={{ margin: 0 }}>
                  Đạt chứng chỉ
                </Tag>
              ) : (
                <Tag color="default" style={{ margin: 0 }}>
                  Chưa cấp
                </Tag>
              )}
            </div>
            <p className={styles.complianceDesc}>
              {truck.adrEquipmentIsAdrCertified
                ? "Phương tiện đạt tiêu chuẩn kỹ thuật ADR cho hàng hóa nguy hiểm đường bộ."
                : "Chưa có chứng chỉ ADR; chỉ sử dụng cho hàng hóa thông thường."}
            </p>
          </div>
        </div>

        {truck.adrEquipmentIsAdrCertified ? (
          <div className={styles.adrClassesRow}>
            <span className={styles.specLabel}>
              Phân lớp ADR được phép chuyên chở
            </span>
            <div className={styles.adrClassesList}>
              {adrClasses.length > 0 ? (
                adrClasses.map((cls) => (
                  <Tag color="orange" key={cls} style={{ margin: 0 }}>
                    {cls.toLowerCase().startsWith("class") || cls.toLowerCase().startsWith("lớp")
                      ? cls
                      : `Lớp ${cls}`}
                  </Tag>
                ))
              ) : (
                <span className={styles.specMuted}>Chưa khai báo phân lớp cụ thể</span>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
};
