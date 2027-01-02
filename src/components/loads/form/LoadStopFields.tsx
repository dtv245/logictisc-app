/**
 * Một điểm lấy hoặc giao: chọn nơi có sẵn là xong, địa chỉ chi tiết gập lại.
 * Khối địa chỉ luôn được mount để giá trị tự điền và kiểm tra bắt buộc vẫn chạy khi đang gập.
 */
import { Button, Col, DatePicker, Form, Row, Typography, type FormInstance } from "antd";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { AddressCoordinateAutofill } from "@/components/forms/AddressCoordinateAutofill";
import { AddressFields } from "@/components/forms/AddressFields";
import { TerminalAddressAutofill } from "@/components/loads/form/TerminalAddressAutofill";
import { TerminalSelect } from "@/components/terminals/TerminalSelect";
import { useStopHoursWarning } from "@/hooks/terminals/useStopHoursWarning";
import { readCoordinate } from "@/utils/forms/coordinateFields";
import { DATE_TIME_DISPLAY_FORMAT, isoDateFieldProps } from "@/utils/forms/dateField";
import { placeName } from "@/utils/loads/loadListRow";
import { hasAddress } from "@/utils/loads/loadReadiness";
import { isDeliveryAfterPickup } from "@/utils/loads/loadSchedule";

interface LoadStopFieldsProps {
  /** Đơn mới bắt buộc có tọa độ để tính được cước. */
  coordinatesRequired: boolean;
  form: FormInstance;
  stop: "origin" | "destination";
}

export function LoadStopFields({ coordinatesRequired, form, stop }: LoadStopFieldsProps) {
  const { t } = useTranslation();
  const [isAddressOpen, setIsAddressOpen] = useState(false);
  const side = stop === "origin" ? "pickup" : "delivery";
  const terminalField = `${stop}TerminalId`;
  const addressPrefix = `${stop}Address`;
  const coordinatePrefix = `${stop}Location`;
  const line1 = Form.useWatch(`${addressPrefix}Line1`, form) as string | undefined;
  const city = Form.useWatch(`${addressPrefix}City`, form) as string | undefined;
  const state = Form.useWatch(`${addressPrefix}State`, form) as string | undefined;
  const address = placeName(line1, city, state);
  const timeField = stop === "origin" ? "requestedPickupDate" : "requestedDeliveryDate";
  const hoursWarning = useStopHoursWarning(
    Form.useWatch(terminalField, form) as string | undefined,
    Form.useWatch(timeField, form),
  );

  // Ô chọn nơi báo lỗi thay cho địa chỉ đang gập, nên có địa chỉ rồi thì lỗi đó hết đúng.
  useEffect(() => {
    if (address && form.getFieldError(terminalField).length > 0) form.setFields([{ name: terminalField, errors: [] }]);
  }, [address, form, terminalField]);

  const toggle = (
    <Button onClick={() => setIsAddressOpen((open) => !open)} size="small" style={{ paddingInline: 0 }} type="link">
      {t(isAddressOpen ? "loadForm.stop.hideAddress" : address ? "loadForm.stop.editAddress" : "loadForm.stop.enterAddress")}
    </Button>
  );

  return (
    <div data-testid={`load-stop-${side}`}>
      <Row gutter={[16, 0]}>
        <Col md={14} xs={24}>
          <Form.Item
            extra={address || null}
            label={t(`loadForm.stop.${side}`)}
            name={terminalField}
            required
            rules={[
              ({ getFieldsValue }) => ({
                validator: async () => {
                  const values = getFieldsValue(true) as Record<string, unknown>;
                  const isComplete = hasAddress(values, stop);
                  if (isComplete && (!coordinatesRequired || readCoordinate(values, coordinatePrefix))) return;
                  // Chưa nhập gì thì một câu báo dưới ô chọn là đủ; thiếu một phần thì phải thấy ô còn thiếu.
                  if (values[terminalField] || address) setIsAddressOpen(true);
                  throw new Error(t(isComplete ? "loadForm.stop.coordinatesRequired" : `loadForm.stop.${side}Required`));
                },
              }),
            ]}
            validateTrigger="onSubmit"
          >
            <TerminalSelect actions={toggle} allowCreate placeholder={t("loadForm.stop.placeholder")} />
          </Form.Item>
        </Col>
        <Col md={10} xs={24}>
          <Form.Item
            label={t(`loadForm.stop.${side}Time`)}
            extra={hoursWarning ? <Typography.Text type="warning">{hoursWarning}</Typography.Text> : null}
            name={timeField}
            {...(stop === "destination" ? { dependencies: ["requestedPickupDate"] } : {})}
            {...isoDateFieldProps}
            rules={[
              stop === "origin"
                ? { required: true, message: t("loadForm.stop.pickupTimeRequired") }
                : ({ getFieldValue }) => ({
                    validator: async (_, value) => {
                      if (!isDeliveryAfterPickup(getFieldValue("requestedPickupDate"), value)) {
                        throw new Error(t("loadList.missing.deliveryBeforePickup"));
                      }
                    },
                  }),
            ]}
          >
            <DatePicker
              format={DATE_TIME_DISPLAY_FORMAT}
              placeholder={t("loadForm.stop.timePlaceholder")}
              showTime={{ format: "HH:mm", minuteStep: 5 }}
              style={{ width: "100%" }}
            />
          </Form.Item>
        </Col>
      </Row>
      <div data-testid={`load-stop-${side}-address`} hidden={!isAddressOpen}>
        <AddressFields
          coordinatePrefix={coordinatePrefix}
          coordinatesRequired={coordinatesRequired && (isAddressOpen || Boolean(address))}
          includeCoordinates
          prefix={addressPrefix}
          required={isAddressOpen || Boolean(address)}
        />
      </div>
      <TerminalAddressAutofill addressPrefix={addressPrefix} coordinatePrefix={coordinatePrefix} form={form} terminalField={terminalField} />
      <AddressCoordinateAutofill addressPrefix={addressPrefix} coordinatePrefix={coordinatePrefix} form={form} />
    </div>
  );
}
