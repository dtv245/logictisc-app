/** Thêm tài xế. */
import { useTranslation } from "react-i18next";

import { EntityFormFrame } from "@/components/crud/EntityFormPage";
import { DriverCreateForm } from "@/components/drivers/DriverCreateForm";
import { routes } from "@/constants/routes";

export const DriverCreate = () => {
  const { t } = useTranslation();
  return (
    <EntityFormFrame backTo={routes.resources.drivers.list} resource="drivers" title={t("drivers.create")}>
      <DriverCreateForm />
    </EntityFormFrame>
  );
};
