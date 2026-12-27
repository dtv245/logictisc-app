/** Thêm khách hàng. */
import { useTranslation } from "react-i18next";

import { EntityCreatePage } from "@/components/crud/EntityFormPage";
import { CustomerForm } from "@/components/customers/CustomerForm";
import { customerFieldErrors } from "@/utils/customers/customerDisplay";

export const CustomerCreate = () => {
  const { t } = useTranslation();
  return (
    <EntityCreatePage
      Form={CustomerForm}
      fieldErrorsOf={(error) => customerFieldErrors(error, t)}
      resource="customers"
      title={t("customers.create")}
    />
  );
};
