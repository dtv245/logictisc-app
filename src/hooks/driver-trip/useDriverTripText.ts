/** Cách ghi điểm dừng, hàng và giờ trên trang của tài xế. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import type { DriverStep, DriverStop } from "@/types/driver-trip/driverTrip.types";
import type { StatusTone } from "@/types/status.types";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { formatMoney } from "@/utils/formatters/money";

const MINUTE = 60_000;

export const useDriverTripText = () => {
  const { i18n, t } = useTranslation();
  const { duration, number, shortDay, time } = useOverviewFormat();

  return useMemo(() => {
    const text = (key: string, values?: Record<string, unknown>) => t(`driverTrip.${key}`, values);
    const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(", ");
    const packages = (count: number | null) => (count === null ? null : text("packages", { count }));
    const weight = (kg: number | null) => (kg === null ? null : `${number(kg)} kg`);

    /** Có bước ghi khác nhau tùy điểm lấy, điểm giao hay điểm nghỉ. */
    const stepText = (group: "stepActions" | "stepNames", { kind, packages: count }: DriverStop, step: DriverStep) => {
      const variant = `${kind}.${step}`;
      const key = i18n.exists(`driverTrip.${group}.${variant}`) ? variant : step;
      return text(`${group}.${key}`, { what: packages(count) ?? text("goods") });
    };

    return {
      /** "5 kiện, 4.000 kg". */
      cargo: ({ packages: count, weightKg }: Pick<DriverStop, "packages" | "weightKg">) => join(packages(count), weight(weightKg)) || "—",
      distance: (km: number) => `${number(km, km < 10 ? 1 : 0)} km`,
      join,
      money: ({ amount, currency }: { amount: number; currency: string }) =>
        formatMoney(amount, { currency, locale: toIntlLocale(i18n.language) }),
      packages,
      shortDay,
      /** Chữ trên nút lớn. */
      stepAction: (stop: DriverStop, step: DriverStep) => stepText("stepActions", stop, step),
      /** "Dỡ hàng, bắt đầu 18:52". */
      stepDone: (stop: DriverStop, step: DriverStep, at: string) =>
        text(`stepDone.${step}`, { step: stepText("stepNames", stop, step), time: time(at) }),
      stepName: (stop: DriverStop, step: DriverStep) => stepText("stepNames", stop, step),
      /** Dòng phụ trong danh sách điểm dừng: "Cái Răng, trước 19:30". */
      stopNote: ({ area, dueAt, kind, packages: count, place }: DriverStop) =>
        join(area ?? place, kind === "delivery" && dueAt ? text("before", { time: time(dueAt) }) : packages(count)),
      /** "Lấy hàng An Khang", "Giao Minh Phát", "Nghỉ 15 phút". */
      stopTitle: ({ customer, kind, restMinutes }: DriverStop) =>
        text(`stopTitle.${kind}`, { name: customer ?? "", time: restMinutes ? duration(restMinutes) : "" }).trim(),
      text,
      time,
      /** So giờ dự kiến với giờ hẹn. */
      timing: ({ dueAt, etaAt }: DriverStop): { label: string; tone: StatusTone } | null => {
        if (!dueAt || !etaAt) return null;
        const early = Math.round((Date.parse(dueAt) - Date.parse(etaAt)) / MINUTE);
        if (early === 0) return { label: text("onTime"), tone: "success" };
        return early > 0
          ? { label: text("early", { time: duration(early) }), tone: "success" }
          : { label: text("late", { time: duration(early) }), tone: "error" };
      },
      weight,
    };
  }, [duration, i18n, number, shortDay, t, time]);
};
