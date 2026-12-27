/** Sửa thông tin khách hàng. */
import { useTranslation } from "react-i18next";

import { EntityEditPage } from "@/components/crud/EntityFormPage";
import { CustomerForm } from "@/components/customers/CustomerForm";
import { customerFieldErrors } from "@/utils/customers/customerDisplay";

const customerName = ({ name }: Record<string, unknown>) => String(name ?? "");

export const CustomerEdit = () => {
  const { t } = useTranslation();
  return (
    <EntityEditPage
      Form={CustomerForm}
      fieldErrorsOf={(error) => customerFieldErrors(error, t)}
      nameOf={customerName}
      resource="customers"
      titleOf={(name) => t("customers.form.editTitle", { name })}
    />
  );
};
