/** Sửa thông tin và tình trạng xe. */
import { useTranslation } from "react-i18next";

import { EntityEditPage } from "@/components/crud/EntityFormPage";
import { TruckForm } from "@/components/trucks/TruckForm";
import { truckPlate } from "@/utils/trucks/truckDisplay";

export const TruckEdit = () => {
  const { t } = useTranslation();
  return (
    <EntityEditPage Form={TruckForm} nameOf={truckPlate} resource="trucks" titleOf={(plate) => t("trucks.form.editTitle", { plate })} />
  );
};
