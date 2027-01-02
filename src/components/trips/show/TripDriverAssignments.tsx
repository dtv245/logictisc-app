import { PlusOutlined, TeamOutlined, UserOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  DatePicker,
  Form,
  InputNumber,
  Modal,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { TRIP_ASSIGNMENT_TYPES } from "@/api/trips/tripExecution.api";
import { EntityPicker } from "@/components/forms/EntityPicker";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { StatusTag } from "@/components/ui/StatusTag";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useTripDriverAssignments } from "@/hooks/trips/useTripDriverAssignments";
import type {
  AssignDriverPayload,
  TripDriverAssignment,
} from "@/types/trips/trips.types";
import { formatDistance } from "@/utils/formatters/distance";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { driverLabel } from "@/utils/forms/relationLabels";
import { getAssignmentRoleLabel, tripKmToMiles } from "@/utils/trips/tripDisplay";

import styles from "./TripShowPage.module.css";

export interface TripDriverAssignmentsProps {
  tripId: string;
  /** Hiện nút phân công / hủy phân công. Mặc định true để giữ hành vi trang chi tiết chuyến. */
  canManage?: boolean;
}

export const TripDriverAssignments = ({
  tripId,
  canManage = true,
}: TripDriverAssignmentsProps) => {
  const { t, i18n } = useTranslation();
  const guard = useSubmitGuard();
  const locale = i18n.language?.startsWith("en") ? "en-US" : "vi-VN";
  const [isModalOpen, setIsModalOpen] = useState(false);
  /** Form nhập quãng đường dự kiến bằng km; đổi sang dặm khi gửi API. */
  const [form] = Form.useForm<Omit<AssignDriverPayload, "plannedMiles"> & { plannedKm?: number }>();

  const {
    drivers,
    isLoading,
    isError,
    error,
    isSubmitting,
    assignDriver,
    unassignDriver,
  } = useTripDriverAssignments(tripId);

  const activeDriverIds = useMemo(
    () => drivers.filter((item) => item.isActive).map((item) => item.driverId),
    [drivers],
  );

  const handleOpenModal = () => {
    form.resetFields();
    form.setFieldsValue({
      assignmentType: "PRIMARY",
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    form.resetFields();
  };
  const discard = useFormDiscardConfirm(form, handleCloseModal);

  const handleAssignSubmit = () =>
    guard(async () => {
      try {
        const values = await form.validateFields();
        const payload: AssignDriverPayload = {
          driverId: values.driverId,
          assignmentType: values.assignmentType || "PRIMARY",
          // Form nhập km theo quyết định hiển thị km/kg/m³; API vẫn nhận dặm (plannedMiles).
          plannedMiles: typeof values.plannedKm === "number" ? tripKmToMiles(values.plannedKm) : undefined,
          effectiveFrom: values.effectiveFrom
            ? (
                values.effectiveFrom as unknown as { toISOString: () => string }
              ).toISOString()
            : undefined,
        };

        const success = await assignDriver(payload);
        if (success) {
          handleCloseModal();
        }
      } catch {
        // Form validation errors handled by antd
      }
    });

  const columns: ColumnsType<TripDriverAssignment> = [
    {
      title: t("trips.driverAssignments.driver", "Tài xế"),
      dataIndex: "driverName",
      key: "driverName",
      render: (name: string, record: TripDriverAssignment) => (
        <Space>
          <UserOutlined style={{ color: "#64748b" }} />
          <Typography.Text strong>{name || record.driverId}</Typography.Text>
        </Space>
      ),
    },
    {
      title: t("trips.driverAssignments.role", "Vai trò phân công"),
      dataIndex: "assignmentType",
      key: "assignmentType",
      render: (role: string) => {
        const isPrimary = (role || "").toUpperCase() === "PRIMARY";
        return (
          <Tag color={isPrimary ? "blue" : "purple"} style={{ marginInlineEnd: 0 }}>
            {getAssignmentRoleLabel(role, t)}
          </Tag>
        );
      },
    },
    {
      title: t("trips.driverAssignments.status", "Trạng thái"),
      dataIndex: "isActive",
      key: "isActive",
      render: (isActive: boolean) => (
        <StatusTag
          label={
            isActive
              ? t("trips.driverAssignments.active", "Đang hiệu lực")
              : t("trips.driverAssignments.closed", "Đã kết thúc")
          }
          tone={isActive ? "success" : "neutral"}
        />
      ),
    },
    {
      title: t("trips.driverAssignments.effectiveFrom", "Hiệu lực từ"),
      dataIndex: "effectiveFrom",
      key: "effectiveFrom",
      render: (val: string) => (
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          {formatDateTime(val)}
        </span>
      ),
    },
    {
      title: t("trips.driverAssignments.effectiveTo", "Hiệu lực đến"),
      dataIndex: "effectiveTo",
      key: "effectiveTo",
      render: (val?: string | null) =>
        val ? (
          <span style={{ fontVariantNumeric: "tabular-nums" }}>
            {formatDateTime(val)}
          </span>
        ) : (
          <Typography.Text type="secondary">—</Typography.Text>
        ),
    },
    {
      title: t("trips.driverAssignments.plannedMiles", "Quãng đường dự kiến (km)"),
      dataIndex: "plannedMiles",
      key: "plannedMiles",
      align: "right",
      render: (miles?: number | null) => (
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          {formatDistance(miles, "mi", { locale, displayUnit: "km", maximumFractionDigits: 1 })}
        </span>
      ),
    },
    {
      title: t("trips.driverAssignments.actualMiles", "Quãng đường thực tế (km)"),
      dataIndex: "actualMiles",
      key: "actualMiles",
      align: "right",
      render: (miles?: number | null) => (
        <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 600 }}>
          {formatDistance(miles, "mi", { locale, displayUnit: "km", maximumFractionDigits: 1 })}
        </span>
      ),
    },
    {
      title: t("columns.actions", "Thao tác"),
      key: "actions",
      render: (_, record: TripDriverAssignment) => {
        if (!record.isActive || !canManage) {
          return <Typography.Text type="secondary">—</Typography.Text>;
        }

        return (
          <Popconfirm
            title={t(
              "trips.driverAssignments.unassignConfirm",
              "Bạn có chắc muốn hủy phân công tài xế này khỏi chuyến?",
            )}
            okText={t("trips.driverAssignments.unassign", "Hủy phân công")}
            cancelText={t("actions.cancel", "Hủy")}
            okButtonProps={{ danger: true, loading: isSubmitting }}
            onConfirm={() => void unassignDriver(record.id)}
          >
            <Button
              danger
              size="small"
              disabled={isSubmitting}
              data-testid={`unassign-btn-${record.id}`}
            >
              {t("trips.driverAssignments.unassign", "Hủy phân công")}
            </Button>
          </Popconfirm>
        );
      },
    },
  ];

  return (
    <section
      className={styles.sectionCard}
      data-testid="trip-driver-assignments-card"
    >
      <div className={styles.sectionHeader}>
        <div className={styles.sectionHeading}>
          <h3 className={styles.sectionTitle}>
            <TeamOutlined className={styles.sectionTitleIcon} aria-hidden="true" />
            <span>{t("trips.driverAssignments.title", "Phân công tài xế")}</span>
          </h3>
          <span className={styles.sectionDesc}>
            {t("trips.driverAssignments.subtitle", {
              defaultValue:
                "Lịch sử phân công tài xế chính, tài xế phụ và quãng đường ghi nhận theo chuyến",
            })}
          </span>
        </div>

        {canManage && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleOpenModal}
            data-testid="assign-driver-btn"
          >
            {t("trips.driverAssignments.assignDriver", "Phân công tài xế")}
          </Button>
        )}
      </div>

      <div className={styles.sectionBody}>
        {isError ? (
          <Alert
            type="error"
            message={t(
              "trips.driverAssignments.loadFailed",
              "Không thể tải danh sách phân công tài xế",
            )}
            description={error?.message}
            showIcon
            style={{ marginBottom: 16 }}
          />
        ) : null}

        <Table<TripDriverAssignment>
          dataSource={drivers}
          columns={columns}
          rowKey="id"
          loading={isLoading}
          pagination={false}
          scroll={{ x: "max-content" }}
          data-testid="driver-assignments-table"
        />
      </div>

      <Modal
        title={t(
          "trips.driverAssignments.assignModalTitle",
          "Phân công tài xế cho chuyến đi",
        )}
        open={isModalOpen}
        onCancel={discard.onCancel}
        onOk={handleAssignSubmit}
        confirmLoading={isSubmitting}
        destroyOnHidden
        data-testid="assign-driver-modal"
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ assignmentType: "PRIMARY" }}
          onKeyDown={preventEnterSubmit}
        >
          <Form.Item
            name="driverId"
            label={t("trips.driverAssignments.driverId", "Tài xế")}
            rules={[
              {
                required: true,
                message: t(
                  "trips.driverAssignments.driverRequired",
                  "Vui lòng chọn tài xế",
                ),
              },
            ]}
          >
            <EntityPicker
              excludeValues={activeDriverIds}
              labelFormat={driverLabel}
              placeholder={t(
                "trips.driverAssignments.driverIdPlaceholder",
                "Tìm và chọn tài xế",
              )}
              required
              resource="drivers"
            />
          </Form.Item>

          <Form.Item
            name="assignmentType"
            label={t("trips.driverAssignments.assignmentType", "Loại phân công")}
            rules={[
              { required: true },
              allowedEnumRule(TRIP_ASSIGNMENT_TYPES, t("forms.enum.legacyValue")),
            ]}
          >
            <EnumSelect
              data-testid="assignment-type-select"
              options={TRIP_ASSIGNMENT_TYPES.map((type) => ({
                label: getAssignmentRoleLabel(type, t),
                value: type,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="effectiveFrom"
            label={t("trips.driverAssignments.effectiveFrom", "Hiệu lực từ")}
          >
            <DatePicker
              showTime
              style={{ width: "100%" }}
              placeholder={t(
                "trips.driverAssignments.nowDefault",
                "Mặc định: Hiện tại",
              )}
            />
          </Form.Item>

          <Form.Item
            name="plannedKm"
            label={t("trips.driverAssignments.plannedMiles", "Quãng đường dự kiến (km)")}
          >
            <InputNumber
              addonAfter="km"
              style={{ width: "100%" }}
              min={0}
              precision={1}
              placeholder="VD: 720"
            />
          </Form.Item>
        </Form>
      </Modal>
    </section>
  );
};
