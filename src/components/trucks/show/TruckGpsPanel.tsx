/** Vị trí GPS hiện tại và lối tắt theo dõi vận hành. */
import {
  CheckOutlined,
  CompassOutlined,
  CopyOutlined,
  ExportOutlined,
} from "@ant-design/icons";
import { Button } from "antd";
import { useNavigate } from "react-router-dom";

import styles from "@/components/trucks/show/TruckShowPage.module.css";
import { VehicleStatus } from "@/components/trucks/VehicleStatus";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";
import type { Truck } from "@/types/trucks/truck.types";

export interface TruckGpsPanelProps {
  truck: Truck;
  hasGps: boolean;
  locationText: string;
  rawGpsCoords: string | null;
  googleMapsUrl: string | null;
  copied: boolean;
  onCopy: (value: string) => void;
}

export const TruckGpsPanel = ({ truck, hasGps, locationText, rawGpsCoords, googleMapsUrl, copied, onCopy }: TruckGpsPanelProps) => {
  const navigate = useNavigate();

  return (
    <section className={styles.panel} aria-labelledby="truck-gps-heading">
      <div className={styles.panelHeader}>
        <div className={styles.panelHeading}>
          <h2 className={styles.panelTitle} id="truck-gps-heading">
            Vị trí & Theo dõi vận hành
          </h2>
          <p className={styles.panelSubtitle}>
            Tọa độ GPS gần nhất do thiết bị định vị gửi về
          </p>
        </div>
      </div>

      <div className={styles.panelBody}>
        <div className={styles.gpsBox}>
          <div className={styles.gpsStatusRow}>
            <span className={styles.gpsSignal}>
              <span
                aria-hidden="true"
                className={hasGps ? styles.gpsDotActive : styles.gpsDotIdle}
              />
              {hasGps ? "Đã ghi nhận tọa độ GPS" : "Chưa có dữ liệu định vị"}
            </span>
            <VehicleStatus status={truck.status} />
          </div>

          <div className={styles.gpsCoordValue}>{locationText}</div>

          {rawGpsCoords ? (
            <div className={styles.gpsRawRow}>
              <span className={styles.monoValue}>Tọa độ thập phân: {rawGpsCoords}</span>
              <Button
                icon={copied ? <CheckOutlined /> : <CopyOutlined />}
                onClick={() => onCopy(rawGpsCoords)}
                size="small"
                type="text"
              >
                {copied ? "Đã chép" : "Sao chép"}
              </Button>
            </div>
          ) : null}
        </div>

        <div className={styles.gpsActions}>
          <Button
            icon={<CompassOutlined />}
            onClick={() => navigate(buildTmsUrl("liveTracking", { truckId: truck.id }))}
          >
            Bản đồ theo dõi trực tiếp
          </Button>
          {googleMapsUrl ? (
            <Button
              href={googleMapsUrl}
              icon={<ExportOutlined />}
              rel="noopener noreferrer"
              target="_blank"
            >
              Mở trên Google Maps
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
};
