/** Thông số kỹ thuật và định danh của xe. */

import styles from "@/components/trucks/show/TruckShowPage.module.css";
import type { Truck } from "@/types/trucks/truck.types";

export interface TruckSpecsPanelProps {
  truck: Truck;
  typeLabel: string;
  capacityText: string;
  capacityAltText: string | null;
}

export const TruckSpecsPanel = ({ truck, typeLabel, capacityText, capacityAltText }: TruckSpecsPanelProps) => {
  return (
    <section className={styles.panel} aria-labelledby="truck-specs-heading">
      <div className={styles.panelHeader}>
        <div className={styles.panelHeading}>
          <h2 className={styles.panelTitle} id="truck-specs-heading">
            Thông số kỹ thuật & Định danh
          </h2>
          <p className={styles.panelSubtitle}>
            Hồ sơ đăng kiểm, phân loại phương tiện và tải trọng cho phép
          </p>
        </div>
        {truck.version !== null && truck.version !== undefined ? (
          <span className={styles.codeChip}>Phiên bản v{truck.version}</span>
        ) : null}
      </div>

      <div className={styles.panelBody}>
        <div className={styles.specGrid}>
          <div className={styles.specCell}>
            <span className={styles.specLabel}>Số hiệu xe / Mã phương tiện</span>
            <span className={`${styles.specValue} ${styles.monoValue}`}>
              {truck.number}
            </span>
          </div>

          <div className={styles.specCell}>
            <span className={styles.specLabel}>Loại phương tiện</span>
            <span className={styles.specValue}>
              <span>{typeLabel}</span>
              <span className={styles.codeChip}>{truck.type}</span>
            </span>
          </div>

          <div className={styles.specCell}>
            <span className={styles.specLabel}>Hãng sản xuất</span>
            <span className={styles.specValue}>
              {truck.make || <span className={styles.specMuted}>Chưa cập nhật</span>}
            </span>
          </div>

          <div className={styles.specCell}>
            <span className={styles.specLabel}>Dòng xe (Model)</span>
            <span className={styles.specValue}>
              {truck.model || <span className={styles.specMuted}>Chưa cập nhật</span>}
            </span>
          </div>

          <div className={styles.specCell}>
            <span className={styles.specLabel}>Năm sản xuất</span>
            <span className={`${styles.specValue} ${styles.monoValue}`}>
              {truck.year ?? <span className={styles.specMuted}>Chưa cập nhật</span>}
            </span>
          </div>

          <div className={styles.specCell}>
            <span className={styles.specLabel}>Tải trọng cho phép</span>
            <span className={`${styles.specValue} ${styles.monoValue}`}>
              <span>{capacityText}</span>
              {capacityAltText ? (
                <span className={styles.specMuted}>({capacityAltText})</span>
              ) : null}
            </span>
          </div>

          <div className={styles.specCell}>
            <span className={styles.specLabel}>Biển số đăng ký</span>
            <span className={styles.specValue}>
              {truck.licensePlate ? (
                <>
                  <span className={styles.monoValue}>{truck.licensePlate}</span>
                  {truck.licensePlateState ? (
                    <span className={styles.plateStatePill}>
                      {truck.licensePlateState}
                    </span>
                  ) : null}
                </>
              ) : (
                <span className={styles.specMuted}>Chưa đăng ký biển số</span>
              )}
            </span>
          </div>

          <div className={styles.specCell}>
            <span className={styles.specLabel}>Số khung (VIN)</span>
            <span className={styles.specValue}>
              {truck.vin ? (
                <span className={styles.monoValue}>{truck.vin}</span>
              ) : (
                <span className={styles.specMuted}>Chưa cập nhật</span>
              )}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
