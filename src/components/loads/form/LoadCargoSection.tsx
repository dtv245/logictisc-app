/** Thẻ "Hàng hóa": đơn mới nhập từng dòng hàng, đơn đang sửa chỉ đổi tổng số kg và m³. */
import { Card, Checkbox, Col, Form, Input, Row, type FormInstance } from "antd";
import { useTranslation } from "react-i18next";

import { NumberInput } from "@/components/forms/NumberInput";
import { LoadGoodsFields } from "@/components/loads/form/LoadGoodsFields";

export function LoadCargoSection({ form, isEdit }: { form: FormInstance; isEdit: boolean }) {
  const { t } = useTranslation();
  const isHazmat = Form.useWatch("isHazmat", form) as boolean | undefined;
  const positive = [{ type: "number" as const, min: 0.001, message: t("loadList.missing.positive") }];

  return (
    <Card title={t("loadForm.goods.title")}>
      {isEdit ? (
        <Row gutter={[16, 0]}>
          <Col md={8} xs={24}>
            <Form.Item extra={t("loadForm.goods.linesHint")} label={t("loadForm.goods.weight")} name="weightKg" rules={positive}>
              <NumberInput min={0.01} placeholder={t("loadForm.goods.unknown")} precision={2} unit="kg" />
            </Form.Item>
          </Col>
          <Col md={8} xs={24}>
            <Form.Item label={t("loadForm.goods.volume")} name="volumeM3" rules={positive}>
              <NumberInput min={0.001} placeholder={t("loadForm.goods.unknown")} precision={3} unit="m³" />
            </Form.Item>
          </Col>
        </Row>
      ) : (
        <LoadGoodsFields />
      )}
      <Form.Item name="isHazmat" style={{ margin: isEdit ? 0 : "12px 0 0" }} valuePropName="checked">
        <Checkbox>{t("loadForm.hazmat.label")}</Checkbox>
      </Form.Item>
      {isHazmat ? (
        <Row gutter={[16, 0]} style={{ marginTop: 12 }}>
          <Col md={8} xs={24}>
            <Form.Item label={t("loadForm.hazmat.class")} name="hazmatClass" rules={[{ required: true, whitespace: true, message: t("loadForm.hazmat.classRequired") }]}>
              <Input placeholder={t("loadForm.hazmat.classPlaceholder")} />
            </Form.Item>
          </Col>
          <Col md={8} xs={24}>
            <Form.Item
              label={t("loadForm.hazmat.un")}
              name="unNumber"
              rules={[
                { required: true, whitespace: true, message: t("loadForm.hazmat.unRequired") },
                { pattern: /^(UN)?\d{4}$/i, message: t("loadForm.hazmat.unInvalid") },
              ]}
            >
              <Input maxLength={16} placeholder={t("loadForm.hazmat.unPlaceholder")} />
            </Form.Item>
          </Col>
        </Row>
      ) : null}
    </Card>
  );
}
