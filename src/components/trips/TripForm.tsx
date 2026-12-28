import { Col, Form, Input, Row } from "antd";
import { useTranslation } from "react-i18next";

import { EntityPicker } from "@/components/forms/EntityPicker";
import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";
import { NumberInput } from "@/components/forms/NumberInput";
import type { EntityFormProps } from "@/types/crud/entityForm.types";
import { positiveNumberRule } from "@/utils/forms/fieldValidators";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { numberedLabel } from "@/utils/forms/relationLabels";

/**
 * TripForm — Form dùng chung cho popup tạo nhanh, trang tạo và trang sửa chuyến.
 * - Giao diện nhập quãng đường bằng km (đổi sang dặm ở lớp submit theo hợp đồng backend).
 * - Trạng thái luôn ẩn, chuyến mới là `PLANNED` (BIZ-01); đổi trạng thái đi qua lệnh nghiệp vụ.
 * - Hỗ trợ chọn tùy chọn một đơn hàng (Load) để gắn ngay sau khi tạo chuyến.
 */
export const TripForm = ({
  form,
  formId,
  initialValues,
  onFinish,
  onValuesChange,
  saveButtonProps,
  isEdit = false,
  isModal = false,
  disabled = false,
  onCancel,
}: EntityFormProps) => {
  const { t } = useTranslation();

  const defaultValues = {
    status: "PLANNED",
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
      onKeyDown={preventEnterSubmit}
      onValuesChange={onValuesChange}
      scrollToFirstError
      validateTrigger="onBlur"
    >
      <div style={isModal ? undefined : { maxWidth: 880, margin: "0 auto" }}>
        <FormSection
          title={t("trips.form.sectionInfoTitle", "Thông tin chuyến xe")}
          description={t(
            "trips.form.sectionInfoDesc",
            "1 chuyến = 1 lượt xe chạy, có thể gom 1 hoặc nhiều đơn",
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
                  positiveNumberRule(t("forms.validation.positive")),
                ]}
              >
                <NumberInput placeholder="240" precision={1} unit="km" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item
                extra={
                  isEdit
                    ? t("trips.form.truckEditExtra", "Đổi xe thì mọi đơn trong chuyến đổi theo")
                    : t("trips.form.truckExtra", "Có thể gán sau bằng nút Sửa ở trang chi tiết chuyến")
                }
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
                    labelFormat={numberedLabel}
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
            saveText={isEdit ? t("crud.saveChanges", "Lưu thay đổi") : t("trips.form.createAction", "Tạo chuyến xe")}
          />
        ) : null}
      </div>
    </Form>
  );
};
