import { PlusOutlined, TeamOutlined, UserOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  DatePicker,
  Form,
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
import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { EntityPicker } from "@/components/forms/EntityPicker";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { NumberInput } from "@/components/forms/NumberInput";
import { StatusTag } from "@/components/ui/StatusTag";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useTripDriverAssignments } from "@/hooks/trips/useTripDriverAssignments";
import type { ApiError } from "@/types/api.types";
import type {
  AssignDriverPayload,
  TripDriverAssignment,
} from "@/types/trips/trips.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { formatDistance } from "@/utils/formatters/distance";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import {
  applyBackendFieldErrors,
  hasBackendFieldErrors,
  type FieldErrorFormTarget,
} from "@/utils/forms/backendFieldErrors";
import { DATE_TIME_DISPLAY_FORMAT } from "@/utils/forms/dateField";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { positiveNumberRule } from "@/utils/forms/fieldValidators";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { driverLabel } from "@/utils/forms/relationLabels";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { getAssignmentRoleLabel, tripKmToMiles } from "@/utils/trips/tripDisplay";

import styles from "./TripShowPage.module.css";

const ASSIGNMENT_FIELD_MAP = { plannedMiles: "plannedKm" } as const;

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
  const locale = toIntlLocale(i18n.language);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);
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

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setAssignError(null);
    form.resetFields();
  };
  const discard = useFormDiscardConfirm(form, handleCloseModal);

  const handleOpenModal = () => {
    discard.resetDirty();
    setAssignError(null);
    form.resetFields();
    form.setFieldsValue({
      assignmentType: "PRIMARY",
    });
    setIsModalOpen(true);
  };

  const handleAssignSubmit = () =>
    guard(async () => {
      setAssignError(null);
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

        const success = await assignDriver(payload, {
          onError: (apiError: ApiError) => {
            if (hasBackendFieldErrors(apiError)) {
              applyBackendFieldErrors(
                form as unknown as FieldErrorFormTarget,
                apiError.errors ?? {},
                ASSIGNMENT_FIELD_MAP,
              );
              setAssignError(null);
              return;
            }
            setAssignError(apiErrorText(apiError, t, t("trips.driverAssignments.assignFailed")));
          },
          silentError: true,
        });
        if (success) {
          discard.resetDirty();
          handleCloseModal();
        }
      } catch {
        // Form validation errors handled by antd
      }
    });

  const columns: ColumnsType<TripDriverAssignment> = [
    {
      title: t("trips.driverAssignments.driver"),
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
      title: t("trips.driverAssignments.role"),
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
      title: t("trips.driverAssignments.status"),
      dataIndex: "isActive",
      key: "isActive",
      render: (isActive: boolean) => (
        <StatusTag
          label={
            isActive
              ? t("trips.driverAssignments.active")
              : t("trips.driverAssignments.closed")
          }
          tone={isActive ? "success" : "neutral"}
        />
      ),
    },
    {
      title: t("trips.driverAssignments.effectiveFrom"),
      dataIndex: "effectiveFrom",
      key: "effectiveFrom",
      render: (val: string) => (
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          {formatDateTime(val)}
        </span>
      ),
    },
    {
      title: t("trips.driverAssignments.effectiveTo"),
      dataIndex: "effectiveTo",
      key: "effectiveTo",
      render: (val: string | null) =>
        val ? (
          <span style={{ fontVariantNumeric: "tabular-nums" }}>
            {formatDateTime(val)}
          </span>
        ) : (
          <Typography.Text type="secondary">—</Typography.Text>
        ),
    },
    {
      title: t("trips.driverAssignments.plannedMiles"),
      dataIndex: "plannedMiles",
      key: "plannedMiles",
      align: "right",
      render: (miles: number | null) =>
        miles != null ? (
          <span style={{ fontVariantNumeric: "tabular-nums" }}>
            {formatDistance(miles, "mi", { displayUnit: "km", locale })}
          </span>
        ) : (
          "—"
        ),
    },
    {
      title: t("trips.driverAssignments.actualMiles"),
      dataIndex: "actualMiles",
      key: "actualMiles",
      align: "right",
      render: (miles: number | null) =>
        miles != null ? (
          <span style={{ fontVariantNumeric: "tabular-nums" }}>
            {formatDistance(miles, "mi", { displayUnit: "km", locale })}
          </span>
        ) : (
          "—"
        ),
    },
    ...(canManage
      ? [
          {
            title: t("common.actions"),
            key: "actions",
            align: "right" as const,
            render: (_: unknown, record: TripDriverAssignment) =>
              record.isActive ? (
                <Popconfirm
                  title={t("trips.driverAssignments.unassignConfirm")}
                  onConfirm={() => void unassignDriver(record.id)}
                  okButtonProps={{ danger: true }}
                >
                  <Button
                    size="small"
                    danger
                    type="link"
                    loading={isSubmitting}
                    data-testid={`unassign-driver-btn-${record.id}`}
                  >
                    {t("trips.driverAssignments.unassign")}
                  </Button>
                </Popconfirm>
              ) : null,
          },
        ]
      : []),
  ];

  return (
    <section
      className={styles.card}
      aria-label={t("trips.driverAssignments.title")}
      data-testid="trip-driver-assignments"
    >
      <div className={styles.cardHeader}>
        <div>
          <h3 className={styles.cardTitle}>
            <TeamOutlined style={{ marginRight: 8 }} />
            {t("trips.driverAssignments.title")}
          </h3>
          <p className={styles.cardSubtitle}>
            {t("trips.driverAssignments.subtitle")}
          </p>
        </div>

        {canManage ? (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleOpenModal}
            data-testid="assign-driver-btn"
          >
            {t("trips.driverAssignments.assignDriver")}
          </Button>
        ) : null}
      </div>

      <div className={styles.cardBody}>
        {isError ? (
          <Alert
            type="error"
            message={t("trips.driverAssignments.loadFailed")}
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

      <ResourceModalFrame
        cancelText={t("actions.cancel")}
        confirmLoading={isSubmitting}
        destroyOnHidden
        errorAlert={assignError}
        okText={t("trips.driverAssignments.assignAction")}
        onCancel={discard.onCancel}
        onOk={handleAssignSubmit}
        open={isModalOpen}
        size="compact"
        title={t("trips.driverAssignments.assignModalTitle")}
      >
        <div data-testid="assign-driver-modal">
          <Form
            form={form}
            layout="vertical"
            initialValues={{ assignmentType: "PRIMARY" }}
            onKeyDown={preventEnterSubmit}
            onValuesChange={discard.markDirty}
            scrollToFirstError
            validateTrigger="onBlur"
          >
            <Form.Item
              name="driverId"
              label={t("trips.driverAssignments.driverId")}
              rules={[
                {
                  required: true,
                  message: t("trips.driverAssignments.driverRequired"),
                },
              ]}
            >
              <EntityPicker
                excludeValues={activeDriverIds}
                labelFormat={driverLabel}
                placeholder={t("trips.driverAssignments.driverIdPlaceholder")}
                required
                resource="drivers"
              />
            </Form.Item>

            <Form.Item
              name="assignmentType"
              label={t("trips.driverAssignments.assignmentType")}
              rules={[
                { required: true, message: t("forms.validation.required") },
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
              label={t("trips.driverAssignments.effectiveFrom")}
            >
              <DatePicker
                format={DATE_TIME_DISPLAY_FORMAT}
                showTime={{ format: "HH:mm" }}
                style={{ width: "100%" }}
                placeholder={t("trips.driverAssignments.nowDefault")}
              />
            </Form.Item>

            <Form.Item
              name="plannedKm"
              label={t("trips.driverAssignments.plannedMiles")}
              rules={[positiveNumberRule(t("forms.validation.positive"))]}
            >
              <NumberInput
                precision={1}
                placeholder={t("trips.driverAssignments.plannedKmPlaceholder")}
                unit="km"
              />
            </Form.Item>
          </Form>
        </div>
      </ResourceModalFrame>
    </section>
  );
};
