import type { BaseRecord } from "@refinedev/core";
import { Col, Form, Input, InputNumber, Row } from "antd";
import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { EntityPicker } from "@/components/forms/EntityPicker";
import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { buildResourceMutation } from "@/components/resources/resourceMutation";
import { FormSection } from "@/components/forms/FormSection";
import { useResourceCreateModal } from "@/hooks/resources/useResourceCreateModal";
import type { CreateTripRequest, TripView } from "@/types/handoff.generated";

export interface TripCreateModalProps {
  trigger: (show: () => void) => ReactNode;
  /** Callback nhận đúng đối tượng TripView trả về từ POST /api/trips */
  onCreated?: (trip: TripView) => void;
}

/**
 * TripCreateModal — Popup tạo mới Chuyến xe (Trip) theo hợp đồng Swagger:
 * - Request: CreateTripRequest (name*, status*, totalDistance*, truckId)
 * - Response: ApiResponseTripView -> TripView (id, number, version, name, status, totalDistance, truckId, truckNumber, dispatchedAt, completedAt, cancelledAt)
 */
export const TripCreateModal = ({ trigger, onCreated }: TripCreateModalProps) => {
  const { t } = useTranslation();
  const resourceLabel = t("resources.trips", { defaultValue: "Chuyến xe" });

  const { form, formProps, formLoading, formId, show, frameProps } = useResourceCreateModal<TripView & BaseRecord>({
    resource: "trips",
    resourceLabel,
    onCreated,
  });

  const initialValues = {
    status: "draft",
    totalDistance: 0,
  };

  return (
    <>
      {trigger(show)}
      <ResourceModalFrame
        {...frameProps}
        cancelText={t("actions.cancel", "Hủy")}
        formId={formId}
        okText={t("actions.create", "Tạo chuyến xe")}
        subtitle={t("crud.createSubtitle", {
          resource: resourceLabel,
          defaultValue: "Khởi tạo hành trình vận chuyển và gán phương tiện thực hiện.",
        })}
        title={t("crud.createTitle", { resource: resourceLabel })}
        width={600}
      >
        <Form
          {...formProps}
          disabled={formLoading}
          form={form}
          id={formId}
          initialValues={initialValues}
          layout="vertical"
          onFinish={async (values) => {
            try {
              const payload: CreateTripRequest = buildResourceMutation(
                "trips",
                values,
              ) as unknown as CreateTripRequest;
              await formProps.onFinish?.(payload as unknown as Record<string, unknown>);
            } catch {
              // Đã được xử lý bởi onMutationError và errorNotification của Refine
            }
          }}
          scrollToFirstError
          validateTrigger="onBlur"
        >
          <FormSection
            title="Thông tin hành trình (Trip)"
            description="Tên hành trình, trạng thái khởi tạo, tổng quãng đường dự kiến và xe tải phụ trách"
          >
            <Row gutter={[24, 0]}>
              <Col span={24}>
                <Form.Item
                  label="Tên chuyến xe / Hành trình"
                  name="name"
                  rules={[
                    { required: true, whitespace: true, message: "Vui lòng nhập tên chuyến xe" },
                  ]}
                >
                  <Input placeholder="Ví dụ: Tuyến Bắc - Nam #108 (Dallas → Houston)" />
                </Form.Item>
              </Col>

              {/* BIZ-01: không chọn trạng thái tùy ý; chuyển trạng thái đi qua lệnh nghiệp vụ. */}
              <Form.Item name="status" hidden>
                <Input />
              </Form.Item>

              <Col xs={24} sm={12}>
                <Form.Item
                  label="Tổng quãng đường dự kiến"
                  name="totalDistance"
                  rules={[{ required: true, message: "Vui lòng nhập tổng quãng đường" }]}
                >
                  <InputNumber
                    addonAfter="mi"
                    min={0}
                    placeholder="0.0"
                    precision={1}
                    style={{ width: "100%" }}
                  />
                </Form.Item>
              </Col>

              <Col span={24}>
                <Form.Item
                  extra="Có thể gán xe ngay hoặc phân công sau trên màn hình chi tiết chuyến xe"
                  label="Xe tải thực hiện (Truck)"
                  name="truckId"
                >
                  <EntityPicker
                    labelFormat={(r) =>
                      r.number ? `${r.number} (${r.licensePlate || "Xe"})` : String(r.id ?? "")
                    }
                    placeholder="Tìm và chọn xe tải (tùy chọn)"
                    resource="trucks"
                  />
                </Form.Item>
              </Col>
            </Row>
          </FormSection>
        </Form>
      </ResourceModalFrame>
    </>
  );
};
