import React, { useEffect } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Row,
  Space,
  Switch,
  Typography,
} from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useTranslation } from "react-i18next";

import { type DriverPayPolicyFormValues, type DriverPayPolicyRequest, type DriverPayPolicyView } from "@/types/drivers/driverPayPolicy.dto";
import { percentToRatio, ratioToPercent } from "@/utils/drivers/driverPayPolicy";
import { PayPolicyRateFields } from "@/components/settlements/PayPolicyRateFields";
import { PayPolicyPeriodFields } from "@/components/settlements/PayPolicyPeriodFields";

const { Title, Text } = Typography;

export interface DriverPayPolicyFormProps {
  mode: "create" | "new-version";
  previousPolicy?: DriverPayPolicyView | null;
  onSubmit: (request: DriverPayPolicyRequest) => Promise<unknown>;
  onCancel?: () => void;
  isLoading?: boolean;
}

export const DriverPayPolicyForm: React.FC<DriverPayPolicyFormProps> = ({
  mode,
  previousPolicy,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const { t } = useTranslation();
  const [form] = Form.useForm<DriverPayPolicyFormValues>();
  const payMethod = Form.useWatch("payMethod", form);
  const isDefaultScope = Form.useWatch("isDefaultScope", form);

  const isNewVersionMode = mode === "new-version" && Boolean(previousPolicy);

  // Initialize or prefill form values
  useEffect(() => {
    if (isNewVersionMode && previousPolicy) {
      form.setFieldsValue({
        policyCode: previousPolicy.policyCode,
        name: previousPolicy.name,
        isDefaultScope: previousPolicy.driverId === null,
        driverId: previousPolicy.driverId,
        payMethod: previousPolicy.payMethod,
        perMileRate: previousPolicy.perMileRate,
        perLoadRate: previousPolicy.perLoadRate,
        hourlyRate: previousPolicy.hourlyRate,
        dailyRate: previousPolicy.dailyRate,
        flatRate: previousPolicy.flatRate,
        revenuePercentageInput: ratioToPercent(previousPolicy.revenuePercentage),
        mileageBasis: previousPolicy.mileageBasis,
        revenueBasis: previousPolicy.revenueBasis,
        detentionRate: previousPolicy.detentionRate,
        detentionFreeMinutes: previousPolicy.detentionFreeMinutes,
        detentionBlockMinutes: previousPolicy.detentionBlockMinutes,
        layoverRate: previousPolicy.layoverRate,
        stopPayRate: previousPolicy.stopPayRate,
        currency: previousPolicy.currency || "VND",
        // Do not prefill effectiveFrom to previous: must be later
        effectiveFrom: undefined,
        effectiveTo: undefined,
      });
    } else {
      form.setFieldsValue({
        isDefaultScope: true,
        payMethod: "PER_MILE",
        mileageBasis: "ACTUAL_ALL_MILES",
        revenueBasis: "INVOICE_SUBTOTAL",
        currency: "VND",
      });
    }
  }, [form, isNewVersionMode, previousPolicy]);

  const handleFinish = async (values: DriverPayPolicyFormValues) => {
    const rawEffectiveFrom = values.effectiveFrom as unknown;
    const formattedEffectiveFrom = dayjs.isDayjs(rawEffectiveFrom)
      ? (rawEffectiveFrom as Dayjs).format("YYYY-MM-DD")
      : typeof rawEffectiveFrom === "string"
      ? rawEffectiveFrom
      : "";

    const rawEffectiveTo = values.effectiveTo as unknown;
    const formattedEffectiveTo = dayjs.isDayjs(rawEffectiveTo)
      ? (rawEffectiveTo as Dayjs).format("YYYY-MM-DD")
      : typeof rawEffectiveTo === "string" && rawEffectiveTo.trim()
      ? rawEffectiveTo
      : null;

    const request: DriverPayPolicyRequest = {
      policyCode: values.policyCode.trim(),
      name: values.name.trim(),
      driverId: values.isDefaultScope ? null : values.driverId || null,
      payMethod: values.payMethod,
      perMileRate: values.perMileRate ?? null,
      perLoadRate: values.perLoadRate ?? null,
      hourlyRate: values.hourlyRate ?? null,
      dailyRate: values.dailyRate ?? null,
      flatRate: values.flatRate ?? null,
      revenuePercentage:
        values.payMethod === "PERCENT_REVENUE"
          ? percentToRatio(values.revenuePercentageInput)
          : null,
      mileageBasis:
        values.payMethod === "PER_MILE" ? values.mileageBasis ?? null : null,
      revenueBasis:
        values.payMethod === "PERCENT_REVENUE"
          ? values.revenueBasis ?? "INVOICE_SUBTOTAL"
          : null,
      detentionRate: values.detentionRate ?? null,
      detentionFreeMinutes: values.detentionFreeMinutes ?? null,
      detentionBlockMinutes: values.detentionBlockMinutes ?? null,
      layoverRate: values.layoverRate ?? null,
      stopPayRate: values.stopPayRate ?? null,
      currency: (values.currency || "VND").toUpperCase(),
      effectiveFrom: formattedEffectiveFrom,
      effectiveTo: formattedEffectiveTo,
    };

    await onSubmit(request);
  };

  return (
    <Card variant="borderless">
      {isNewVersionMode && previousPolicy && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 24 }}
          message={
            <span>
              {t(
                "settlements.creatingVersion",
                `Creating new version (v${previousPolicy.policyVersion + 1}) for policy "${previousPolicy.policyCode}". Scope and Code are immutable.`
              )}
            </span>
          }
          description={
            <div>
              <Text strong>{t("settlements.previousEffectiveFrom", "Previous Effective From")}: </Text>
              <span>{previousPolicy.effectiveFrom}</span>
              {previousPolicy.effectiveTo && (
                <>
                  <Text strong style={{ marginLeft: 16 }}>
                    {t("settlements.previousEffectiveTo", "Previous Effective To")}:{" "}
                  </Text>
                  <span>{previousPolicy.effectiveTo}</span>
                </>
              )}
            </div>
          }
        />
      )}

      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        initialValues={{
          isDefaultScope: true,
          payMethod: "PER_MILE",
          mileageBasis: "ACTUAL_ALL_MILES",
          revenueBasis: "INVOICE_SUBTOTAL",
          currency: "VND",
        }}
      >
        <Title level={5}>
          {t("settlements.policyIdentification", "Policy Identification")}
        </Title>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="policyCode"
              label={t("settlements.policyCode", "Policy Code")}
              rules={[
                { required: true, message: t("settlements.policyCodeRequired", "Policy code is required") },
                { max: 80, message: t("settlements.policyCodeMax", "Max 80 characters") },
              ]}
            >
              <Input
                disabled={isNewVersionMode}
                placeholder="e.g. POL-DRV-STANDARD-2026"
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="name"
              label={t("settlements.policyName", "Policy Name")}
              rules={[
                { required: true, message: t("settlements.policyNameRequired", "Policy name is required") },
                { max: 200, message: t("settlements.policyNameMax", "Max 200 characters") },
              ]}
            >
              <Input placeholder="e.g. Standard Regional Driver Pay Policy" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="isDefaultScope"
              label={t("settlements.scopeType", "Driver Scope")}
              valuePropName="checked"
            >
              <Switch
                disabled={isNewVersionMode}
                checkedChildren={t("settlements.defaultAllDrivers", "Default (All Drivers)")}
                unCheckedChildren={t("settlements.specificDriver", "Specific Driver")}
              />
            </Form.Item>
          </Col>
          {!isDefaultScope && (
            <Col xs={24} md={12}>
              <Form.Item
                name="driverId"
                label={t("settlements.driverId", "Driver UUID")}
                rules={[
                  {
                    required: !isDefaultScope,
                    message: t("settlements.driverIdRequired", "Driver UUID is required for driver-specific scope"),
                  },
                ]}
              >
                <Input
                  disabled={isNewVersionMode}
                  placeholder="Enter driver UUID"
                />
              </Form.Item>
            </Col>
          )}
        </Row>

        <Title level={5} style={{ marginTop: 16 }}>
          {t("settlements.rateMethod", "Pay Method & Base Rates")}
        </Title>
        <PayPolicyRateFields payMethod={payMethod} />

        <Title level={5} style={{ marginTop: 16 }}>
          {t("settlements.detentionAndAccessorial", "Detention & Accessorial Rates")}
        </Title>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item
              name="detentionRate"
              label={t("settlements.detentionRate", "Detention Rate (per hour)")}
            >
              <InputNumber min={0} step={1} style={{ width: "100%" }} />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="detentionFreeMinutes"
              label={t("settlements.detentionFreeMinutes", "Detention Free Minutes")}
            >
              <InputNumber min={0} step={15} style={{ width: "100%" }} placeholder="e.g. 120" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="detentionBlockMinutes"
              label={t("settlements.detentionBlockMinutes", "Detention Block Minutes")}
            >
              <InputNumber min={1} step={15} style={{ width: "100%" }} placeholder="e.g. 15" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="layoverRate"
              label={t("settlements.layoverRate", "Layover Rate")}
            >
              <InputNumber min={0} step={1} style={{ width: "100%" }} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="stopPayRate"
              label={t("settlements.stopPayRate", "Stop Pay Rate")}
            >
              <InputNumber min={0} step={1} style={{ width: "100%" }} />
            </Form.Item>
          </Col>
        </Row>

        <Title level={5} style={{ marginTop: 16 }}>
          {t("settlements.currencyAndEffectiveDates", "Currency & Effective Validity (Date-Only)")}
        </Title>
        <PayPolicyPeriodFields
          isNewVersionMode={isNewVersionMode}
          previousPolicy={previousPolicy}
        />

        <Form.Item style={{ marginTop: 24 }}>
          <Space>
            <Button type="primary" htmlType="submit" loading={isLoading}>
              {isNewVersionMode
                ? t("settlements.submitNewVersion", "Create New Version")
                : t("settlements.submitCreatePolicy", "Create Policy")}
            </Button>
            {onCancel && (
              <Button onClick={onCancel} disabled={isLoading}>
                {t("actions.cancel", "Cancel")}
              </Button>
            )}
          </Space>
        </Form.Item>
      </Form>
    </Card>
  );
};
