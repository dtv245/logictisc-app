/** Sửa hồ sơ gốc của tài xế. */
import { useTranslation } from "react-i18next";

import { EntityEditPage } from "@/components/crud/EntityFormPage";
import { DriverForm } from "@/components/drivers/DriverForm";
import { driverName } from "@/utils/drivers/driverDisplay";

export const DriverEdit = () => {
  const { t } = useTranslation();
  return (
    <EntityEditPage Form={DriverForm} nameOf={driverName} resource="drivers" titleOf={(name) => t("drivers.form.editTitle", { name })} />
  );
};
