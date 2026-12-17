/** Tài xế chính và tài xế phụ được phân công cho xe. */
import {
  UserOutlined,
} from "@ant-design/icons";
import { Button } from "antd";
import { useNavigate } from "react-router-dom";

import styles from "@/components/trucks/show/TruckShowPage.module.css";
import { routes } from "@/constants/routes";
import type { Truck } from "@/types/trucks/truck.types";

const getInitials = (name: string | null | undefined): string => {
  if (!name?.trim()) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
};

export interface TruckDriversPanelProps {
  truck: Truck;
  canEdit: boolean;
  editUrl: string;
}

export const TruckDriversPanel = ({ truck, canEdit, editUrl }: TruckDriversPanelProps) => {
  const navigate = useNavigate();

  return (
    <section className={styles.panel} aria-labelledby="truck-drivers-heading">
      <div className={styles.panelHeader}>
        <div className={styles.panelHeading}>
          <h2 className={styles.panelTitle} id="truck-drivers-heading">
            Phân công tài xế
          </h2>
          <p className={styles.panelSubtitle}>
            Nhân sự điều khiển gắn liền với phương tiện
          </p>
        </div>
        {canEdit ? (
          <Button
            onClick={() => navigate(editUrl)}
            size="small"
            type="link"
          >
            Cập nhật
          </Button>
        ) : null}
      </div>

      <div className={styles.panelBody}>
        <div className={styles.driverStack}>
          {/* Tài xế chính */}
          <div
            className={`${styles.driverCard} ${
              !truck.mainDriverName ? styles.driverCardEmpty : ""
            }`}
          >
            <div className={styles.driverIdentity}>
              <span
                className={`${styles.driverAvatar} ${
                  !truck.mainDriverName ? styles.driverAvatarEmpty : ""
                }`}
                aria-hidden="true"
              >
                {truck.mainDriverName ? (
                  getInitials(truck.mainDriverName)
                ) : (
                  <UserOutlined />
                )}
              </span>
              <div className={styles.driverMeta}>
                <span className={styles.driverRole}>Tài xế chính</span>
                <span
                  className={`${styles.driverName} ${
                    !truck.mainDriverName ? styles.driverNameEmpty : ""
                  }`}
                >
                  {truck.mainDriverName || "Chưa phân công tài xế chính"}
                </span>
              </div>
            </div>

            {truck.mainDriverId ? (
              <Button
                onClick={() =>
                  navigate(
                    routes.resources.drivers.show.replace(
                      ":id",
                      encodeURIComponent(truck.mainDriverId!),
                    ),
                  )
                }
                size="small"
              >
                Xem hồ sơ
              </Button>
            ) : canEdit ? (
              <Button onClick={() => navigate(editUrl)} size="small">
                Phân công
              </Button>
            ) : null}
          </div>

          {/* Tài xế phụ */}
          <div
            className={`${styles.driverCard} ${
              !truck.secondaryDriverName ? styles.driverCardEmpty : ""
            }`}
          >
            <div className={styles.driverIdentity}>
              <span
                className={`${styles.driverAvatar} ${
                  !truck.secondaryDriverName ? styles.driverAvatarEmpty : ""
                }`}
                aria-hidden="true"
              >
                {truck.secondaryDriverName ? (
                  getInitials(truck.secondaryDriverName)
                ) : (
                  <UserOutlined />
                )}
              </span>
              <div className={styles.driverMeta}>
                <span className={styles.driverRole}>Tài xế phụ</span>
                <span
                  className={`${styles.driverName} ${
                    !truck.secondaryDriverName ? styles.driverNameEmpty : ""
                  }`}
                >
                  {truck.secondaryDriverName || "Không có tài xế phụ"}
                </span>
              </div>
            </div>

            {truck.secondaryDriverId ? (
              <Button
                onClick={() =>
                  navigate(
                    routes.resources.drivers.show.replace(
                      ":id",
                      encodeURIComponent(truck.secondaryDriverId!),
                    ),
                  )
                }
                size="small"
              >
                Xem hồ sơ
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
};
