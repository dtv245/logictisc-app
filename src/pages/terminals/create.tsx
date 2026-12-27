/** Thêm địa điểm kho bãi. */
import { useTranslation } from "react-i18next";

import { EntityCreatePage } from "@/components/crud/EntityFormPage";
import { TerminalForm } from "@/components/terminals/TerminalForm";
import { terminalFieldErrors } from "@/utils/terminals/terminalDisplay";

export const TerminalCreate = () => {
  const { t } = useTranslation();
  return (
    <EntityCreatePage
      Form={TerminalForm}
      fieldErrorsOf={(error) => terminalFieldErrors(error, t)}
      resource="terminals"
      title={t("terminals.create")}
    />
  );
};
