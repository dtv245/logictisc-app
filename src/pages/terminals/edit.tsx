/** Sửa địa điểm kho bãi. */
import { useTranslation } from "react-i18next";

import { EntityEditPage } from "@/components/crud/EntityFormPage";
import { TerminalForm } from "@/components/terminals/TerminalForm";
import { terminalFieldErrors } from "@/utils/terminals/terminalDisplay";

const terminalName = ({ name }: Record<string, unknown>) => String(name ?? "");

export const TerminalEdit = () => {
  const { t } = useTranslation();
  return (
    <EntityEditPage
      Form={TerminalForm}
      fieldErrorsOf={(error) => terminalFieldErrors(error, t)}
      nameOf={terminalName}
      resource="terminals"
      titleOf={(name) => t("terminals.form.editTitle", { name })}
    />
  );
};
