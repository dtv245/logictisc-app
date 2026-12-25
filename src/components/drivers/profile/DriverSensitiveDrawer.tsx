import type { TFunction } from "i18next";
import { Alert, Descriptions, Drawer, Spin, Typography } from "antd";

import { ForbiddenState, NotFoundState, QueryErrorState } from "@/components/ui/ErrorStates";
import type {
  DriverProfileSectionDefinition,
} from "@/components/drivers/profile/driverProfileSections";
import {
  fieldName,
  formatFieldValue,
  getErrorMessage,
  getErrorStatus,
} from "@/components/drivers/profile/driverProfileFields";

export function SensitiveDrawer({
  data,
  error,
  loading,
  open,
  definition,
  locale,
  t,
  onClose,
}: {
  data: Record<string, unknown> | undefined;
  error: unknown;
  loading: boolean;
  open: boolean;
  definition: DriverProfileSectionDefinition;
  locale: string;
  t: TFunction;
  onClose: () => void;
}) {
  return (
    <Drawer open={open} title={t("driverProfile.actions.sensitiveTitle")} onClose={onClose} width={Math.min(480, typeof window === "undefined" ? 480 : window.innerWidth - 24)} destroyOnHidden>
      <Alert type="warning" showIcon message={t("driverProfile.sensitiveNotice")} style={{ marginBottom: 16 }} />
      {loading ? <Spin /> : null}
      {getErrorStatus(error) === 403 ? <ForbiddenState /> : null}
      {getErrorStatus(error) === 404 ? <NotFoundState /> : null}
      {error && ![403, 404].includes(getErrorStatus(error) ?? 0) ? <QueryErrorState description={getErrorMessage(error)} /> : null}
      {data ? <Descriptions bordered size="small" column={1} items={Object.entries(data).filter(([key]) => ["nationalIdNumber", "personalTaxCode", "licenseNumber", "socialInsuranceNumber", "healthInsuranceCardNumber", "taxCode", "accountNumber"].includes(key)).map(([key, value]) => ({
        key,
        label: fieldName({ key }, t),
        children: typeof value === "string" ? <Typography.Text copyable>{value}</Typography.Text> : formatFieldValue(key, value, definition, locale, t),
      }))} /> : null}
    </Drawer>
  );
}
