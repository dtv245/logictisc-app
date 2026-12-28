/** Số liệu của một khách, tính từ các đơn và hóa đơn backend trả về. */
import type { Invoice } from "@/types/invoices/invoice.types";
import type { Load } from "@/types/loads/load.types";
import { isInvoiceIssued } from "@/utils/invoices/invoiceStatus";
import { placeName } from "@/utils/loads/loadListRow";
import { isStatus } from "@/utils/status/statusMatch";

const DAY = 86_400_000;
const ON_TIME_DAYS = 90;

const isCancelled = (load: Load) => Boolean(load.cancelledAt) || isStatus(load.status, "CANCELLED");
const isDelivered = (load: Load) => isStatus(load.status, "DELIVERED") || isStatus(load.status, "COMPLETED");
const isMoving = (load: Load) => !isCancelled(load) && !isDelivered(load) && !isStatus(load.status, "DRAFT");

/** Ngày giao của đơn: đã giao thì lấy ngày giao thật, chưa thì ngày khách hẹn. */
export const loadDay = (load: Load): string | null =>
  load.deliveredAt ?? load.requestedDeliveryDate ?? load.requestedPickupDate ?? null;

const sameMonth = (value: string | null, now: Date) => {
  if (!value) return false;
  const date = new Date(value);
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
};

/** Cùng cách tính với báo cáo giao đúng hẹn của backend: đơn đã giao và có ngày khách hẹn. */
const onTimePercent = (loads: readonly Load[], now: Date): number | null => {
  const since = now.getTime() - ON_TIME_DAYS * DAY;
  const dated = loads.filter(
    ({ deliveredAt, requestedDeliveryDate }) => deliveredAt && requestedDeliveryDate && Date.parse(deliveredAt) >= since,
  );
  if (dated.length === 0) return null;
  const onTime = dated.filter((load) => Date.parse(load.deliveredAt ?? "") <= Date.parse(load.requestedDeliveryDate ?? ""));
  return Math.round((onTime.length / dated.length) * 100);
};

export interface CustomerPlace {
  city: string;
  deliveries: number;
  name: string;
  pickups: number;
}

/** Nơi lấy và giao của khách, nơi dùng nhiều nhất đứng trước. */
const usualPlaces = (loads: readonly Load[], limit: number): CustomerPlace[] => {
  const places = new Map<string, CustomerPlace>();
  const add = (kind: "deliveries" | "pickups", line?: string | null, ...area: (string | null | undefined)[]) => {
    const city = placeName(...area);
    const name = line?.trim() || city;
    if (!name) return;
    const key = `${name}|${city}`.toLowerCase();
    const place = places.get(key) ?? { city: name === city ? "" : city, deliveries: 0, name, pickups: 0 };
    place[kind] += 1;
    places.set(key, place);
  };
  for (const load of loads) {
    add("pickups", load.originAddressLine1, load.originAddressCity, load.originAddressState);
    add("deliveries", load.destinationAddressLine1, load.destinationAddressCity, load.destinationAddressState);
  }
  return [...places.values()]
    .sort((left, right) => right.pickups + right.deliveries - left.pickups - left.deliveries)
    .slice(0, limit);
};

export const summarizeCustomerLoads = (all: readonly Load[], now: Date) => {
  const loads = all.filter((load) => !isCancelled(load));
  return {
    month: loads
      .filter((load) => sameMonth(loadDay(load), now))
      .sort((left, right) => String(loadDay(right)).localeCompare(String(loadDay(left)))),
    onTime: onTimePercent(loads, now),
    places: usualPlaces(loads, 4),
    running: loads.filter(isMoving),
  };
};

/** Đơn đã giao mà chưa có hóa đơn nào phát hành cho đơn đó. */
export const loadsToInvoice = (loads: readonly Load[], invoices: readonly Invoice[]): Load[] => {
  const issued = new Set(invoices.filter(isInvoiceIssued).map(({ loadId }) => loadId));
  return loads.filter((load) => isDelivered(load) && !isCancelled(load) && !issued.has(load.id));
};

/** Số đơn chưa vào hóa đơn và tổng cước của chúng, tính riêng một loại tiền. */
export const uninvoicedLoads = (loads: readonly Load[], invoices: readonly Invoice[], currency: string) => {
  const waiting = loadsToInvoice(loads, invoices).filter((load) => (load.deliveryCostCurrency || currency) === currency);
  return { amount: waiting.reduce((sum, load) => sum + Number(load.deliveryCostAmount ?? 0), 0), count: waiting.length };
};
