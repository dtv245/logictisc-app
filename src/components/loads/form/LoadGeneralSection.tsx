/** Thẻ "Khách và tuyến": khách, loại đơn, điều phối viên, điểm lấy và điểm giao. */
import { Card, Col, Collapse, Form, Input, Row, Typography, type FormInstance } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { CustomerQuickCreateLink } from "@/components/customers/CustomerQuickCreateLink";
import { EntityPicker } from "@/components/forms/EntityPicker";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { CustomerRouteSuggestion } from "@/components/loads/form/CustomerRouteSuggestion";
import { LOAD_KNOWN_TYPE_CODES, LOAD_SERVICE_CODES, LOAD_SOURCE_CODES } from "@/components/loads/form/loadFormConfig";
import { LoadStopFields } from "@/components/loads/form/LoadStopFields";
import { useLoadCustomer } from "@/hooks/loads/useLoadCustomer";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { loadRouteName } from "@/utils/loads/loadRouteName";

const employeeName = (employee: Record<string, unknown>) =>
  String(employee.name ?? "") || `${employee.firstName ?? ""} ${employee.lastName ?? ""}`.trim() || String(employee.id);

interface LoadGeneralSectionProps {
  form: FormInstance;
  isEdit: boolean;
}

export function LoadGeneralSection({ form, isEdit }: LoadGeneralSectionProps) {
  const { t } = useTranslation();
  const format = useLoadFormat();
  const [customerPickerKey, setCustomerPickerKey] = useState(0);
  const customerId = Form.useWatch("customerId", form) as string | undefined;
  const currentType = Form.useWatch("type", form) as string | undefined;
  const originCity = Form.useWatch("originAddressCity", form) as string | undefined;
  const destinationCity = Form.useWatch("destinationAddressCity", form) as string | undefined;
  const customer = useLoadCustomer({ customerId: customerId ?? "" });
  const routeName = loadRouteName({ originAddressCity: originCity, destinationAddressCity: destinationCity });
  // Giữ mã loại đơn hợp lệ đã lưu (FTL, LTL, DRY_VAN) để sửa ghi chú không bị kẹt,
  // nhưng vẫn chặn giá trị lạ ngoài danh sách backend chấp nhận (L-09).
  const allowedTypeCodes =
    currentType && (LOAD_KNOWN_TYPE_CODES as readonly string[]).includes(currentType) && !(LOAD_SERVICE_CODES as readonly string[]).includes(currentType)
      ? [...LOAD_SERVICE_CODES, currentType]
      : LOAD_SERVICE_CODES;

  const customerNotes = [
    customer.name && !customer.taxId?.trim() ? t("loadForm.customer.noTaxId") : null,
    customer.notes?.trim() ? t("loadForm.customer.notes", { notes: customer.notes.trim() }) : null,
  ].filter(Boolean);

  return (
    <Card title={t("loadForm.route.title")}>
      {/* Trạng thái chỉ đổi qua lệnh nghiệp vụ, nhưng lệnh sửa phải gửi lại đủ trường. */}
      <Form.Item hidden name="status"><Input /></Form.Item>
      <Row gutter={[16, 0]}>
        <Col md={8} xs={24}>
          <Form.Item
            extra={
              <>
                <CustomerQuickCreateLink
                  onCreated={(created) => {
                    if (!created.id) return;
                    form.setFieldValue("customerId", created.id);
                    setCustomerPickerKey((current) => current + 1);
                  }}
                />
                {customerNotes.map((note) => <div key={note}>{note}</div>)}
              </>
            }
            label={t("loadForm.customer.label")}
            name="customerId"
            rules={[{ required: true, message: t("loadForm.customer.required") }]}
          >
            <EntityPicker
              key={customerPickerKey}
              labelFormat={(record) => record.name || String(record.id)}
              placeholder={t("loadForm.customer.placeholder")}
              resource="customers"
            />
          </Form.Item>
        </Col>
        <Col md={8} xs={24}>
          <Form.Item label={t("loadForm.customer.contact")}>
            <Input
              aria-label={t("loadForm.customer.contact")}
              placeholder={t(customer.name ? "loadForm.customer.noContact" : "loadForm.customer.contactPlaceholder")}
              readOnly
              value={[customer.contactName, customer.phone].filter(Boolean).join(", ")}
              variant="filled"
            />
          </Form.Item>
        </Col>
        <Col md={8} xs={24}>
          <Form.Item
            label={t("loadForm.reference.label")}
            name="externalSourceId"
            rules={[{ max: 100, message: t("loadForm.maxLength", { max: 100 }) }]}
          >
            <Input placeholder={t("loadForm.reference.placeholder")} />
          </Form.Item>
        </Col>
        <Col md={8} xs={24}>
          <Form.Item
            label={t("loadForm.type.label")}
            name="type"
            rules={[
              { required: true, message: t("loadForm.type.required") },
              allowedEnumRule(LOAD_KNOWN_TYPE_CODES, t("loadForm.type.legacyNotice")),
            ]}
          >
            <EnumSelect
              legacyMessage={t("loadForm.type.legacyNotice")}
              options={allowedTypeCodes.map((value) => ({ value, label: format.typeName(value) }))}
            />
          </Form.Item>
        </Col>
        <Col md={8} xs={24}>
          <Form.Item
            label={t("loadForm.source.label")}
            name="source"
            rules={[
              { required: true, message: t("loadForm.source.required") },
              allowedEnumRule(LOAD_SOURCE_CODES, t("loadForm.source.legacyNotice")),
            ]}
          >
            <EnumSelect
              legacyMessage={t("loadForm.source.legacyNotice")}
              options={LOAD_SOURCE_CODES.map((value) => ({ value, label: format.sourceName(value) }))}
            />
          </Form.Item>
        </Col>
        <Col md={8} xs={24}>
          <Form.Item label={t("loadForm.dispatcher.label")} name="assignedDispatcherId">
            <EntityPicker labelFormat={employeeName} placeholder={t("loadForm.dispatcher.placeholder")} resource="employees" />
          </Form.Item>
        </Col>
      </Row>

      {isEdit ? null : <CustomerRouteSuggestion form={form} />}
      <LoadStopFields coordinatesRequired={!isEdit} form={form} stop="origin" />
      <LoadStopFields coordinatesRequired={!isEdit} form={form} stop="destination" />

      <Collapse
        className="form-more"
        ghost
        items={[
          {
            key: "more",
            forceRender: true,
            label: <Typography.Text type="secondary">{t("loadForm.more.title")}</Typography.Text>,
            children: (
              <Row gutter={[16, 0]}>
                <Col md={8} xs={24}>
                  <Form.Item extra={t("loadForm.more.nameHint")} label={t("loadForm.more.name")} name="name">
                    <Input placeholder={routeName || t("loadForm.more.namePlaceholder")} />
                  </Form.Item>
                </Col>
                <Col md={8} xs={24}>
                  <Form.Item label={t("loadForm.more.provider")} name="externalSourceProvider">
                    <Input placeholder={t("loadForm.more.providerPlaceholder")} />
                  </Form.Item>
                </Col>
                <Col md={8} xs={24}>
                  <Form.Item
                    label={t("loadForm.more.broker")}
                    name="externalBrokerReference"
                    rules={[{ max: 100, message: t("loadForm.maxLength", { max: 100 }) }]}
                  >
                    <Input placeholder={t("loadForm.more.brokerPlaceholder")} />
                  </Form.Item>
                </Col>
              </Row>
            ),
          },
        ]}
      />
    </Card>
  );
}
