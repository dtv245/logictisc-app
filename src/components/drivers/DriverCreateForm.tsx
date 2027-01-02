/**
 * Thêm tài xế: nhập một lần cả thông tin, giấy tờ, hợp đồng và liên hệ. Mỗi thẻ là một lần gửi
 * riêng; thẻ nào đã lưu thì khóa lại, thẻ nào lỗi thì giữ nguyên dữ liệu để sửa và lưu tiếp.
 */
import { useNotification, useOne, useWarnAboutChange, type BaseRecord } from "@refinedev/core";
import { Alert, Col, ConfigProvider, DatePicker, Form, Input, Row, type FormInstance } from "antd";
import dayjs from "dayjs";
import { useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

import { DriverReadyCard } from "@/components/drivers/DriverReadyCard";
import { DriverRecordCols } from "@/components/drivers/profile/DriverRecordFields";
import { SalaryFields } from "@/components/drivers/SalaryFields";
import { FleetPicker } from "@/components/forms/FleetPicker";
import { FormSection } from "@/components/forms/FormSection";
import { StatusTag } from "@/components/ui/StatusTag";
import { DEFAULT_CURRENCY } from "@/constants/currency";
import { recordPath, routes } from "@/constants/routes";
import { useDriverAccess } from "@/hooks/drivers/useDriverAccess";
import { useDriverIntake, type IntakeFailure, type IntakeStep } from "@/hooks/drivers/useDriverIntake";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { apiErrorText } from "@/utils/http/apiErrorText";
import {
  hasValue,
  intakeChecklist,
  intakeFields,
  isGroupFilled,
  type DriverIntakeValues,
  type IntakeSection,
} from "@/utils/drivers/driverIntake";
import { nowInVietnam } from "@/utils/drivers/driverRecordValues";
import { missingLicenseClass } from "@/utils/drivers/licenseClass";
import { applyBackendFieldErrors, type FieldErrorFormTarget } from "@/utils/forms/backendFieldErrors";
import { DATE_DISPLAY_FORMAT, isoDateFieldProps } from "@/utils/forms/dateField";
import { phoneNumberRule } from "@/utils/forms/fieldValidators";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { allowUnsavedNavigation } from "@/utils/forms/unsavedGuardBypass";

const Third = ({ children }: { children: ReactNode }) => <Col md={8} xs={24}>{children}</Col>;
const Half = ({ children }: { children: ReactNode }) => <Col sm={12} xs={24}>{children}</Col>;

/** Phần đã lưu thì khóa: sửa ở hồ sơ, không gửi lại từ đây. */
const Lock = ({ children, when }: { children: ReactNode; when: boolean }) => (
  <ConfigProvider componentDisabled={when}>{children}</ConfigProvider>
);

const useNeededClass = (form: FormInstance<DriverIntakeValues>): string | null => {
  const licenseClass = Form.useWatch(["groups", "licenses", "licenseClass"], form) as string | undefined;
  const truckId = Form.useWatch("defaultVehicleId", form);
  const { data } = useOne<BaseRecord>({
    errorNotification: false,
    id: truckId,
    queryOptions: { enabled: Boolean(truckId), retry: false },
    resource: "trucks",
  });
  return truckId ? missingLicenseClass(licenseClass, data?.data.vehicleCapacity) : null;
};

interface FailureAlertProps {
  driverId?: string;
  failures: readonly IntakeFailure[];
}

const FailureAlert = ({ driverId, failures }: FailureAlertProps) => {
  const { t } = useTranslation();
  if (failures.length === 0) return null;
  return (
    <Alert
      action={driverId ? <Link to={recordPath(routes.resources.drivers.show, driverId)}>{t("drivers.open")}</Link> : null}
      className="action-alert"
      description={
        <ul className="plain-list">
          {failures.map(({ error, step }) => (
            <li key={step}>
              {t("drivers.form.failure", {
                group: t(step === "driver" ? "drivers.form.person" : `driverProfile.sections.${step}`),
                reason: apiErrorText(error, t, t("driverProfile.errors.saveFailed")),
              })}
            </li>
          ))}
        </ul>
      }
      message={t(`drivers.form.${driverId ? "partlySaved" : "notSaved"}`)}
      showIcon
      style={{ marginBottom: 16 }}
      type="error"
    />
  );
};

export const DriverCreateForm = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { open } = useNotification();
  const { setWarnWhen } = useWarnAboutChange();
  const guard = useSubmitGuard();
  const { canViewHr } = useDriverAccess();
  const { driverId, failures, isSaving, save, saved } = useDriverIntake(canViewHr);
  const [form] = Form.useForm<DriverIntakeValues>();
  const values = Form.useWatch([], form) ?? {};
  const neededClass = useNeededClass(form);
  const isReady = useRef(false);
  const text = (key: string) => t(`drivers.form.${key}`);

  const isSaved = (step: IntakeStep) => saved.includes(step);
  /** Thẻ gồm nhiều lần gửi: chỉ ghi "Đã lưu" khi mọi phần có nhập đều đã lưu. */
  const savedTag = (...steps: ("driver" | IntakeSection)[]) => {
    const filled = steps.filter((step) => step === "driver" || isGroupFilled(values.groups?.[step]));
    return filled.length > 0 && filled.every(isSaved) ? <StatusTag label={text("saved")} tone="success" /> : null;
  };
  const group = (section: IntakeSection, span?: number) => (
    <Lock when={isSaved(section)}>
      <DriverRecordCols
        fields={intakeFields(section).filter(
          // Hợp đồng không thời hạn thì backend không nhận ngày hết hạn.
          ({ key }) => section !== "contracts" || key !== "expiryDate" || needsContractExpiry,
        )}
        form={form as unknown as FormInstance<Record<string, unknown>>}
        path={["groups", section]}
        span={span}
      />
    </Lock>
  );
  const contractType = values.groups?.contracts?.contractType;
  const needsContractExpiry = hasValue(contractType) && contractType !== "INDEFINITE";

  const submit = (submitted: DriverIntakeValues) =>
    guard(async () => {
      const result = await save(submitted, isReady.current);
      if (result.failures.length === 0 && result.driverId) {
        setWarnWhen(false);
        allowUnsavedNavigation();
        open?.({ message: text(isReady.current ? "savedReady" : "savedLater"), type: "success" });
        navigate(recordPath(routes.resources.drivers.show, result.driverId), { replace: true });
        return;
      }
      window.scrollTo({ behavior: "smooth", top: 0 });
      const [first] = result.failures;
      const prefix = first.step === "driver" ? "" : `groups.${first.step}.`;
      const errors = Object.entries(first.error.errors ?? {}).map(([key, messages]) => [`${prefix}${key}`, messages]);
      applyBackendFieldErrors(form as unknown as FieldErrorFormTarget, Object.fromEntries(errors));
    });

  return (
    <>
      <FailureAlert driverId={driverId} failures={failures} />
      <Form<DriverIntakeValues>
        form={form}
        initialValues={{ joinedDate: dayjs().startOf("day").toISOString(), salaryCurrency: DEFAULT_CURRENCY, salaryType: "MONTHLY" }}
        layout="vertical"
        onFinish={(submitted) => void submit(submitted)}
        onKeyDown={preventEnterSubmit}
        onValuesChange={() => setWarnWhen(true)}
        scrollToFirstError={{ block: "center" }}
        validateTrigger="onBlur"
      >
        <Row gutter={[16, 16]}>
          <Col lg={16} xs={24}>
            <FormSection extra={savedTag("driver", "profile")} title={text("person")}>
              <Row gutter={[16, 0]}>
                <Lock when={isSaved("driver")}>
                  <Half>
                    <Form.Item
                      label={text("fullName")}
                      name="fullName"
                      rules={[
                        { message: text("fullNameRequired"), required: true, whitespace: true },
                        { message: text("fullNameShort"), pattern: /\S\s+\S/ },
                      ]}
                    >
                      <Input />
                    </Form.Item>
                  </Half>
                  <Half>
                    <Form.Item
                      label={text("phone")}
                      name="phoneNumber"
                      rules={[
                        { message: text("phoneRequired"), required: true, whitespace: true },
                        phoneNumberRule(t("forms.validation.phoneInvalid")),
                      ]}
                    >
                      <Input inputMode="tel" />
                    </Form.Item>
                  </Half>
                  <Half>
                    <Form.Item
                      label={text("email")}
                      name="email"
                      rules={[
                        { message: text("emailRequired"), required: true, whitespace: true },
                        { message: text("emailInvalid"), type: "email" },
                      ]}
                    >
                      <Input inputMode="email" />
                    </Form.Item>
                  </Half>
                </Lock>
                {group("profile")}
              </Row>
            </FormSection>
            <FormSection extra={savedTag("licenses", "health-checks")} title={text("papers")}>
              <Row gutter={[16, 0]}>
                {group("licenses", 6)}
                {group("health-checks", 6)}
              </Row>
            </FormSection>
            <FormSection extra={savedTag("driver", "contracts", "bank-accounts")} title={text("work")}>
              <Row gutter={[16, 0]}>
                <Lock when={isSaved("driver")}>
                  <Third>
                    <Form.Item
                      {...isoDateFieldProps}
                      label={text("joinedDate")}
                      name="joinedDate"
                      rules={[{ message: text("joinedDateRequired"), required: true }]}
                    >
                      <DatePicker format={DATE_DISPLAY_FORMAT} style={{ width: "100%" }} />
                    </Form.Item>
                  </Third>
                </Lock>
                <Third>
                  <Form.Item label={t("driverProfile.fields.defaultVehicleId")} name="defaultVehicleId">
                    <FleetPicker resource="trucks" />
                  </Form.Item>
                </Third>
              </Row>
              <Lock when={isSaved("driver")}>
                <SalaryFields form={form} />
              </Lock>
              {canViewHr ? (
                <>
                  <Row gutter={[16, 0]}>{group("contracts", 8)}</Row>
                  <Row gutter={[16, 0]}>{group("bank-accounts", 8)}</Row>
                </>
              ) : null}
            </FormSection>
            <FormSection extra={savedTag("emergency-contacts")} title={text("emergency")}>
              <Row gutter={[16, 0]}>{group("emergency-contacts", 8)}</Row>
            </FormSection>
          </Col>
          <Col lg={8} xs={24}>
            <DriverReadyCard
              checks={intakeChecklist(values, { canViewHr, isClassTooLow: neededClass !== null, today: nowInVietnam() })}
              isSaving={isSaving}
              neededClass={neededClass}
              onSave={(ready) => {
                isReady.current = ready;
                form.submit();
              }}
            />
          </Col>
        </Row>
      </Form>
    </>
  );
};
