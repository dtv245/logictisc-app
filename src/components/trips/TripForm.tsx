import { Col, Form, type FormInstance, Input, InputNumber, Row, type ButtonProps } from "antd";
import { useTranslation } from "react-i18next";

import { EntityPicker } from "@/components/forms/EntityPicker";
import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";

export interface TripFormValues {
  name: string;
  status: string;
  totalDistanceKm: number;
  truckId?: string;
  initialLoadId?: string;
}

export interface TripFormProps {
  form: FormInstance;
  formId?: string;
  initialValues?: Partial<TripFormValues>;
  onFinish?: (values: Record<string, unknown>) => void;
  saveButtonProps?: ButtonProps;
  isEdit?: boolean;
  isModal?: boolean;
  disabled?: boolean;
  onCancel?: () => void;
}

/**
 * TripForm — Form dùng chung cho modal tạo nhanh (TripCreateModal) và trang /trips/create.
 * - Giao diện nhập quãng đường bằng km (đổi sang dặm ở lớp submit theo hợp đồng backend).
 * - Trạng thái khởi tạo luôn ẩn với giá trị "draft" (BIZ-01).
 * - Hỗ trợ chọn tùy chọn một đơn hàng (Load) để gắn ngay sau khi tạo chuyến.
 */
export const TripForm = ({
  form,
  formId,
  initialValues,
  onFinish,
  saveButtonProps,
  isEdit = false,
  isModal = false,
  disabled = false,
  onCancel,
}: TripFormProps) => {
  const { t } = useTranslation();

  const defaultValues: Partial<TripFormValues> = {
    status: "draft",
    totalDistanceKm: 0,
    ...initialValues,
  };

  return (
    <Form
      disabled={disabled}
      form={form}
      id={formId}
      initialValues={defaultValues}
      layout="vertical"
      onFinish={onFinish}
      scrollToFirstError
      validateTrigger="onBlur"
    >
      <div style={isModal ? undefined : { maxWidth: 880, margin: "0 auto" }}>
        <FormSection
          title={t("trips.form.sectionInfoTitle", "Thông tin chuyến xe")}
          description={t(
            "trips.form.sectionInfoDesc",
            "Tên hành trình, tổng quãng đường dự kiến (km) và xe tải phụ trách",
          )}
        >
          <Row gutter={[20, 0]}>
            <Col span={24}>
              <Form.Item
                label={t("trips.form.nameLabel", "Tên chuyến xe / Hành trình")}
                name="name"
                rules={[
                  {
                    required: true,
                    whitespace: true,
                    message: t("trips.form.nameRequired", "Vui lòng nhập tên chuyến xe"),
                  },
                ]}
              >
                <Input
                  placeholder={t(
                    "trips.form.namePlaceholder",
                    "Ví dụ: Tuyến HCM – Bình Dương #108",
                  )}
                />
              </Form.Item>
            </Col>

            {/* BIZ-01: không chọn trạng thái tùy ý; chuyển trạng thái đi qua lệnh nghiệp vụ. */}
            <Form.Item name="status" hidden>
              <Input />
            </Form.Item>

            <Col xs={24} sm={12}>
              <Form.Item
                label={t("trips.form.distanceLabel", "Tổng quãng đường dự kiến")}
                name="totalDistanceKm"
                rules={[
                  {
                    required: true,
                    message: t("trips.form.distanceRequired", "Vui lòng nhập tổng quãng đường"),
                  },
                ]}
              >
                <InputNumber
                  addonAfter="km"
                  min={0}
                  placeholder="0.0"
                  precision={1}
                  style={{ width: "100%" }}
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item
                extra={t(
                  "trips.form.truckExtra",
                  "Tùy chọn — có thể phân công sau trên màn chi tiết chuyến",
                )}
                label={t("trips.form.truckLabel", "Xe tải thực hiện")}
                name="truckId"
              >
                <EntityPicker
                  labelFormat={(r) =>
                    r.number ? `${r.number} (${r.licensePlate || "Xe"})` : String(r.id ?? "")
                  }
                  placeholder={t(
                    "trips.form.truckPlaceholder",
                    "Tìm và chọn xe tải (tùy chọn)",
                  )}
                  resource="trucks"
                />
              </Form.Item>
            </Col>
          </Row>
        </FormSection>

        {!isEdit ? (
          <FormSection
            title={t("trips.form.sectionLoadTitle", "Đơn hàng ban đầu (Tùy chọn)")}
            description={t(
              "trips.form.sectionLoadDesc",
              "Gắn sẵn một đơn hàng vào chuyến ngay khi tạo để tự sinh điểm lấy và giao hàng",
            )}
          >
            <Row gutter={[20, 0]}>
              <Col span={24}>
                <Form.Item
                  extra={t(
                    "trips.form.initialLoadExtra",
                    "Sau khi tạo chuyến, hệ thống sẽ tự gắn đơn hàng này vào lộ trình chuyến.",
                  )}
                  label={t("trips.form.initialLoadLabel", "Đơn hàng cần gắn vào chuyến")}
                  name="initialLoadId"
                >
                  <EntityPicker
                    infiniteScroll
                    labelFormat={(r) =>
                      r.name
                        ? `#${r.number ?? ""} · ${r.name}`
                        : r.number
                          ? `#${r.number}`
                          : String(r.id ?? "")
                    }
                    placeholder={t(
                      "trips.form.initialLoadPlaceholder",
                      "Tìm theo mã hoặc tên đơn hàng (tùy chọn)",
                    )}
                    resource="loads"
                  />
                </Form.Item>
              </Col>
            </Row>
          </FormSection>
        ) : null}

        {!isModal ? (
          <FormFooterBar
            isLoading={disabled}
            onCancel={onCancel}
            saveButtonProps={saveButtonProps}
            saveText={t("actions.create", "Tạo chuyến xe")}
          />
        ) : null}
      </div>
    </Form>
  );
};
