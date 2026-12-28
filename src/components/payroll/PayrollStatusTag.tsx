import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { statusTone } from "@/utils/status/statusTone";

/** Nhãn trạng thái của cả bảng lương. */
export const PayrollStatusTag = ({ status }: { status: string }) => (
  <StatusTag label={useTranslation().t(`payrollRuns.status.${status}`, { defaultValue: status })} tone={statusTone(status, "payroll")} />
);
