/**
 * TruckShow — Màn hình chi tiết phương tiện (xe tải) với bố cục hiện đại:
 * Thanh điều hướng & thao tác, Hero tổng quan kèm KPI nhanh, và lưới 2 cột
 * (Thông số kỹ thuật & An toàn ADR | Phân công tài xế & Vị trí GPS).
 */

import { useCallback, useState } from "react";
import { useCan, useShow } from "@refinedev/core";
import {
  ArrowLeftOutlined,
  CheckOutlined,
  CompassOutlined,
  CopyOutlined,
  DashboardOutlined,
  EditOutlined,
  EnvironmentOutlined,
  ExportOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { Alert, Button, Skeleton, Tag, Tooltip } from "antd";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { VehicleStatus } from "@/components/trucks/VehicleStatus";
import { VehicleTypeImage } from "@/components/trucks/VehicleTypeImage";
import { routes } from "@/constants/routes";
import type { ApiError } from "@/types/api.types";
import type { Truck } from "@/types/trucks/truck.types";
import {
  formatCapacity,
  formatCapacityAlt,
  formatLocation,
  getVehicleTypeLabel,
} from "@/utils/vehicle";

import styles from "@/components/trucks/show/TruckShowPage.module.css";

const getInitials = (name: string | null | undefined): string => {
  if (!name?.trim()) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
};

const parseAdrClasses = (raw: string | null | undefined): string[] => {
  if (!raw?.trim()) return [];
  return raw
    .split(/[,;/]+/)
    .map((item) => item.trim())
    .filter(Boolean);
};

const formatTruckHeading = (truck: Truck, typeLabel: string): string => {
  const makeModel = [truck.make, truck.model].filter(Boolean).join(" ").trim();
  if (makeModel) {
    return truck.year ? `${makeModel} (${truck.year})` : makeModel;
  }
  return `${typeLabel} · ${truck.number}`;
};

export const TruckShow = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { queryResult } = useShow<Truck, ApiError>({ resource: "trucks" });
  const { data: editPermission } = useCan({ action: "edit", resource: "trucks" });
  const canEdit = editPermission?.can === true;

  const [copiedKey, setCopiedKey] = useState<"vin" | "gps" | null>(null);

  const truck = queryResult.data?.data;

  const handleCopy = useCallback((key: "vin" | "gps", value: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(value);
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current));
    }, 1800);
  }, []);

  if (queryResult.isError) {
    return (
      <main className={styles.page}>
        <div className={styles.container}>
          <div className={styles.topBar}>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate(routes.resources.trucks.list)}
            >
              Danh sách xe
            </Button>
          </div>
          <Alert
            action={
              <Button onClick={() => void queryResult.refetch()} size="small">
                {t("actions.retry", "Thử lại")}
              </Button>
            }
            description={queryResult.error?.message}
            message="Không thể tải thông tin phương tiện"
            showIcon
            type="error"
          />
        </div>
      </main>
    );
  }

  if (queryResult.isLoading || !truck) {
    return (
      <main className={styles.page}>
        <div className={styles.container}>
          <div className={styles.heroCard} style={{ padding: 24 }}>
            <Skeleton active avatar={{ shape: "square", size: 80 }} paragraph={{ rows: 3 }} />
          </div>
          <div className={styles.contentGrid}>
            <div className={styles.panel} style={{ padding: 24 }}>
              <Skeleton active paragraph={{ rows: 6 }} />
            </div>
            <div className={styles.panel} style={{ padding: 24 }}>
              <Skeleton active paragraph={{ rows: 5 }} />
            </div>
          </div>
        </div>
      </main>
    );
  }

  const typeLabel = getVehicleTypeLabel(truck.type);
  const heading = formatTruckHeading(truck, typeLabel);
  const capacityText = formatCapacity(truck.vehicleCapacity);
  const capacityAltText = formatCapacityAlt(truck.vehicleCapacity);
  const hasGps =
    typeof truck.currentLocationLatitude === "number" &&
    typeof truck.currentLocationLongitude === "number" &&
    Number.isFinite(truck.currentLocationLatitude) &&
    Number.isFinite(truck.currentLocationLongitude);
  const locationText = formatLocation(
    truck.currentLocationLatitude,
    truck.currentLocationLongitude,
  );
  const rawGpsCoords = hasGps
    ? `${truck.currentLocationLatitude!.toFixed(5)}, ${truck.currentLocationLongitude!.toFixed(5)}`
    : null;
  const googleMapsUrl = hasGps
    ? `https://www.google.com/maps?q=${encodeURIComponent(
        `${truck.currentLocationLatitude},${truck.currentLocationLongitude}`,
      )}`
    : null;
  const adrClasses = parseAdrClasses(truck.adrEquipmentAllowedClasses);

  const safetySummaryTitle = truck.adrEquipmentIsAdrCertified
    ? "Đạt chuẩn ADR"
    : truck.isHazmatPlacarded
      ? "Có biển Hazmat"
      : "Vận tải tiêu chuẩn";

  const safetySummarySubtext = truck.adrEquipmentIsAdrCertified
    ? adrClasses.length > 0
      ? `Phân lớp: ${adrClasses.join(", ")}`
      : "Đủ điều kiện hàng nguy hiểm"
    : truck.isHazmatPlacarded
      ? "Trang bị khung biển cảnh báo"
      : "Chưa đăng ký thiết bị ADR";

  const editUrl = routes.resources.trucks.edit.replace(
    ":id",
    encodeURIComponent(truck.id),
  );

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        {/* Thanh điều hướng & thao tác nhanh */}
        <header className={styles.topBar}>
          <div className={styles.topBarLeft}>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate(routes.resources.trucks.list)}
            >
              Danh sách xe
            </Button>
            <nav aria-label="Đường dẫn" className={styles.breadcrumb}>
              <span>Đội xe</span>
              <span aria-hidden="true">/</span>
              <span>Phương tiện</span>
              <span aria-hidden="true">/</span>
              <span className={styles.breadcrumbCurrent}>#{truck.number}</span>
            </nav>
          </div>

          <div className={styles.topBarActions}>
            <Button
              icon={<ReloadOutlined />}
              loading={queryResult.isFetching}
              onClick={() => void queryResult.refetch()}
            >
              Làm mới
            </Button>
            <Button
              icon={<CompassOutlined />}
              onClick={() => navigate(routes.tmsFlow.liveTracking)}
            >
              Theo dõi trực tiếp
            </Button>
            {canEdit ? (
              <Button
                icon={<EditOutlined />}
                onClick={() => navigate(editUrl)}
                type="primary"
              >
                Chỉnh sửa
              </Button>
            ) : null}
          </div>
        </header>

        {/* Khối Hero tổng quan phương tiện */}
        <section className={styles.heroCard} aria-label="Tổng quan phương tiện">
          <div className={styles.heroMain}>
            <div className={styles.heroThumbWrap}>
              <VehicleTypeImage
                height={78}
                type={truck.type}
                typeName={typeLabel}
                width={116}
              />
            </div>

            <div className={styles.heroInfo}>
              <div className={styles.heroBadgeRow}>
                <span className={styles.vehicleCodeBadge} data-testid="truck-show-number">
                  #{truck.number}
                </span>
                <VehicleStatus status={truck.status} />
                <Tag className={styles.typeTag} color="blue">
                  {typeLabel}
                </Tag>
                {truck.isHazmatPlacarded ? (
                  <Tag
                    className={styles.safetyBadgeHazmat}
                    icon={<WarningOutlined />}
                  >
                    Có biển Hazmat
                  </Tag>
                ) : null}
                {truck.adrEquipmentIsAdrCertified ? (
                  <Tag
                    className={styles.safetyBadgeAdr}
                    icon={<SafetyCertificateOutlined />}
                  >
                    Đạt chuẩn ADR
                  </Tag>
                ) : null}
              </div>

              <h1 className={styles.heroTitle}>{heading}</h1>

              <div className={styles.heroMetaRow}>
                <span className={styles.heroMetaItem}>
                  <span className={styles.heroMetaLabel}>Biển số:</span>
                  {truck.licensePlate ? (
                    <>
                      <span className={styles.heroMetaStrong}>{truck.licensePlate}</span>
                      {truck.licensePlateState ? (
                        <span className={styles.plateStatePill}>
                          {truck.licensePlateState}
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <span>Chưa đăng ký biển số</span>
                  )}
                </span>

                <span className={styles.heroMetaItem}>
                  <span className={styles.heroMetaLabel}>Số khung (VIN):</span>
                  {truck.vin ? (
                    <>
                      <span className={`${styles.heroMetaStrong} ${styles.monoValue}`}>
                        {truck.vin}
                      </span>
                      <Tooltip title={copiedKey === "vin" ? "Đã sao chép VIN" : "Sao chép số khung"}>
                        <Button
                          aria-label="Sao chép số khung VIN"
                          className={styles.copyBtn}
                          icon={copiedKey === "vin" ? <CheckOutlined /> : <CopyOutlined />}
                          onClick={() => handleCopy("vin", truck.vin!)}
                          size="small"
                          type="text"
                        />
                      </Tooltip>
                    </>
                  ) : (
                    <span>Chưa cập nhật</span>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* 4 chỉ số vận hành nhanh */}
          <div className={styles.kpiGrid}>
            <div className={styles.kpiItem}>
              <span className={styles.kpiIcon} aria-hidden="true">
                <DashboardOutlined />
              </span>
              <div className={styles.kpiBody}>
                <div className={styles.kpiLabel}>Tải trọng thiết kế</div>
                <div className={styles.kpiValue}>{capacityText}</div>
                {capacityAltText ? (
                  <div className={styles.kpiSubtext}>{capacityAltText}</div>
                ) : null}
              </div>
            </div>

            <div className={styles.kpiItem}>
              <span className={`${styles.kpiIcon} ${styles.kpiIconBlue}`} aria-hidden="true">
                <UserOutlined />
              </span>
              <div className={styles.kpiBody}>
                <div className={styles.kpiLabel}>Tài xế phụ trách</div>
                <div className={styles.kpiValue}>
                  {truck.mainDriverName || "Chưa phân công"}
                </div>
                <div className={styles.kpiSubtext}>
                  {truck.secondaryDriverName
                    ? `Tài xế phụ: ${truck.secondaryDriverName}`
                    : "Chưa có tài xế phụ"}
                </div>
              </div>
            </div>

            <div className={styles.kpiItem}>
              <span className={`${styles.kpiIcon} ${styles.kpiIconGreen}`} aria-hidden="true">
                <EnvironmentOutlined />
              </span>
              <div className={styles.kpiBody}>
                <div className={styles.kpiLabel}>Vị trí GPS hiện tại</div>
                <div className={styles.kpiValue}>{locationText}</div>
                <div className={styles.kpiSubtext}>
                  {hasGps ? "Đã đồng bộ tọa độ" : "Chờ tín hiệu định vị"}
                </div>
              </div>
            </div>

            <div className={styles.kpiItem}>
              <span className={`${styles.kpiIcon} ${styles.kpiIconAmber}`} aria-hidden="true">
                <SafetyCertificateOutlined />
              </span>
              <div className={styles.kpiBody}>
                <div className={styles.kpiLabel}>Tiêu chuẩn an toàn</div>
                <div className={styles.kpiValue}>{safetySummaryTitle}</div>
                <div className={styles.kpiSubtext}>{safetySummarySubtext}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Nội dung 2 cột: Trái (Thông số + An toàn ADR) | Phải (Tài xế + Vị trí GPS) */}
        <div className={styles.contentGrid}>
          <div className={styles.columnStack}>
            {/* Panel 1: Thông số kỹ thuật & Định danh */}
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

            {/* Panel 2: Tiêu chuẩn an toàn & Thiết bị ADR */}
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
          </div>

          {/* Cột phụ bên phải */}
          <aside className={styles.columnStack}>
            {/* Panel 3: Phân công tài xế */}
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

            {/* Panel 4: Vị trí & Theo dõi vận hành */}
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
                        icon={copiedKey === "gps" ? <CheckOutlined /> : <CopyOutlined />}
                        onClick={() => handleCopy("gps", rawGpsCoords)}
                        size="small"
                        type="text"
                      >
                        {copiedKey === "gps" ? "Đã chép" : "Sao chép"}
                      </Button>
                    </div>
                  ) : null}
                </div>

                <div className={styles.gpsActions}>
                  <Button
                    icon={<CompassOutlined />}
                    onClick={() => navigate(routes.tmsFlow.liveTracking)}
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
          </aside>
        </div>
      </div>
    </main>
  );
};
