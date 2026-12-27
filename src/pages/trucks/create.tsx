/** Thêm xe. */
import { useTranslation } from "react-i18next";

import { EntityCreatePage } from "@/components/crud/EntityFormPage";
import { TruckForm } from "@/components/trucks/TruckForm";

export const TruckCreate = () => {
  const { t } = useTranslation();
  return (
    <EntityCreatePage
      Form={TruckForm}
      description={t("trucks.form.createHint")}
      resource="trucks"
      title={t("trucks.form.createTitle")}
    />
  );
};
