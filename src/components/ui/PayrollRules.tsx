/** Bảng lương lấy mức thuế và bảo hiểm ở đâu ra: nơi áp dụng, loại lao động và bản chính sách. */
import { Descriptions } from "antd";
import { useTranslation } from "react-i18next";

export interface PayrollRulesProps {
  jurisdiction?: { countryCode: string; localityCode?: string | null; subdivisionCode?: string | null } | null;
  policyVersion?: number | null;
  /** Nơi backend lấy ra vùng áp dụng: hồ sơ tài xế, mức chung của công ty hoặc khai riêng. */
  source?: string | null;
  workerClassification?: string | null;
}

export const PayrollRules = ({ jurisdiction, policyVersion, source, workerClassification }: PayrollRulesProps) => {
  const { t } = useTranslation();
  const text = (key: string, values?: Record<string, unknown>) => t(`payrollRuns.rules.${key}`, values);
  const named = (group: string, value: string) => text(`${group}.${value}`, { defaultValue: value });

  return (
    <Descriptions
      column={1}
      items={[
        { children: jurisdiction?.countryCode ?? "—", key: "country", label: text("country") },
        ...(jurisdiction?.subdivisionCode ? [{ children: jurisdiction.subdivisionCode, key: "region", label: text("region") }] : []),
        ...(jurisdiction?.localityCode ? [{ children: jurisdiction.localityCode, key: "locality", label: text("locality") }] : []),
        { children: workerClassification ? named("workers", workerClassification) : "—", key: "worker", label: text("worker") },
        { children: source ? named("sources", source) : "—", key: "source", label: text("source") },
        { children: policyVersion ? text("version", { version: policyVersion }) : "—", key: "policy", label: text("policy") },
      ]}
      size="small"
    />
  );
};
