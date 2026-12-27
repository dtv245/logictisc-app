/** Ô chọn một xe hoặc một chuyến, hiện biển số và số chuyến thay cho mã. */
import { useTranslation } from "react-i18next";

import { EntityPicker, type EntityPickerProps } from "@/components/forms/EntityPicker";

interface FleetPickerProps extends Pick<EntityPickerProps, "id" | "onChange" | "value"> {
  resource: "trips" | "trucks";
}

export const FleetPicker = ({ resource, ...input }: FleetPickerProps) => {
  const { t } = useTranslation();
  return (
    <EntityPicker
      {...input}
      labelFormat={({ licensePlate, number }) =>
        resource === "trips" ? t("trucks.place.trip", { number: String(number ?? "") }) : String(licensePlate || number || "")
      }
      resource={resource}
    />
  );
};
