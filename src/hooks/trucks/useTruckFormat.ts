/** Cách ghi xe theo ngôn ngữ đang chọn. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useMapTerminals } from "@/hooks/tms-flow/useMapTerminals";
import type { Truck } from "@/types/trucks/truck.types";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { truckBody, truckCapacity } from "@/utils/trucks/truckDisplay";
import { describeTruckPlace } from "@/utils/trucks/truckPlace";

export const useTruckFormat = () => {
  const { i18n, t } = useTranslation();
  const terminals = useMapTerminals();

  return useMemo(() => {
    const locale = toIntlLocale(i18n.language);
    const number = (value: number) => value.toLocaleString(locale, { maximumFractionDigits: 0 });
    return {
      body: (truck: Truck) => truckBody(truck, t, locale),
      capacity: (truck: Truck) => truckCapacity(truck.vehicleCapacity, locale),
      number,
      place: (truck: Pick<Truck, "currentLocationLatitude" | "currentLocationLongitude">) => {
        const place = describeTruckPlace(truck, terminals);
        return t(`trucks.place.${place.kind}`, place.kind === "away" ? { ...place, km: number(place.km) } : { ...place });
      },
    };
  }, [i18n, t, terminals]);
};
