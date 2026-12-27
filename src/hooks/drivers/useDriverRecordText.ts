/** Cách ghi một trường của hồ sơ tài xế để đọc: ngày, tiền, lựa chọn, số bị che. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { DEFAULT_CURRENCY } from "@/constants/currency";
import { SENSITIVE_FIELDS, type DriverRecordField } from "@/constants/driverRecords";
import { ATTENDANCE_TIME_ZONE } from "@/utils/drivers/attendance";
import { maskedNumber, type DriverRecordRow } from "@/utils/drivers/driverRecordValues";
import { formatDateOnly, formatDateTime } from "@/utils/formatters/dateTime";
import { displayValue } from "@/utils/formatters/display";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { formatMoney } from "@/utils/formatters/money";

export const useDriverRecordText = () => {
  const { i18n, t } = useTranslation();

  return useMemo(() => {
    const options = { locale: toIntlLocale(i18n.language), timeZone: ATTENDANCE_TIME_ZONE };
    const money = (value: unknown, currency?: unknown) =>
      value === null || value === undefined || value === ""
        ? "—"
        : formatMoney(value as number | string, {
            currency: typeof currency === "string" && currency ? currency : DEFAULT_CURRENCY,
            locale: options.locale,
          });
    const choice = (value: unknown) => {
      const text = displayValue(value);
      return t(`driverProfile.values.${text}`, { defaultValue: text });
    };
    const moment = (value: string) => formatDateTime(value, options);
    const date = (value?: string | null) => (value ? formatDateOnly(value, options) : "—");

    return {
      /** Giá trị của các ô chọn; backend trả chữ lạ thì ghi nguyên chữ đó. */
      choice,
      date,
      fieldName: (key: string) => t(`driverProfile.fields.${key}`),
      /** Ngày kèm giờ, giờ Việt Nam. */
      moment,
      money,
      text: (field: DriverRecordField, record: DriverRecordRow): string => {
        const value = record[field.key];
        if (value === null || value === undefined || value === "") return "—";
        if (SENSITIVE_FIELDS.includes(field.key)) return maskedNumber(value);
        switch (field.kind) {
          case "boolean":
          case "yesNo":
            return t(`driverProfile.values.${value ? "yes" : "no"}`);
          case "date":
          case "day":
            return date(String(value));
          case "datetime":
            return moment(String(value));
          case "document":
            return t("driverProfile.values.attached");
          case "money":
            return money(value, record.fineCurrency);
          case "select":
            return choice(value);
          default:
            return displayValue(value);
        }
      },
    };
  }, [i18n.language, t]);
};
