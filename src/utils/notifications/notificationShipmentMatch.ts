/** Tìm lô hàng mà thông báo nhắc tới, theo ID hoặc số lô. */
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type {
  NotificationRecord,
} from "@/types/notifications/notificationTriage.types";

const UUID_REGEX =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

const LOAD_NUMBER_PATTERNS = [
  /(?:load|lô\s*hàng|lô|đơn\s*hàng|đơn|shipment|ld)[-\s#:]*(\d{2,10})/i,
  /#(\d{2,10})\b/i,
];

export const extractUuid = (text: string): string | undefined =>
  text.match(UUID_REGEX)?.[0];

const extractLoadNumber = (text: string): number | undefined => {
  for (const pattern of LOAD_NUMBER_PATTERNS) {
    const match = text.match(pattern);
    if (match?.[1]) {
      const parsed = Number(match[1]);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return undefined;
};

export const matchShipmentForNotification = (
  record: NotificationRecord,
  combinedText: string,
  shipments: readonly TmsShipmentView[],
): { shipment?: TmsShipmentView; explicitLoadId?: string; explicitLoadNumber?: number } => {
  const explicitLoadId =
    record.loadId?.trim() ||
    record.shipmentId?.trim() ||
    (record.entityType?.toLowerCase() === "load" ? record.entityId?.trim() : undefined);

  if (explicitLoadId) {
    const byId = shipments.find((item) => item.id === explicitLoadId);
    return { shipment: byId, explicitLoadId };
  }

  const explicitLoadNumber =
    record.loadNumber != null && !Number.isNaN(Number(record.loadNumber))
      ? Number(record.loadNumber)
      : extractLoadNumber(`${record.title} ${record.message}`);

  if (explicitLoadNumber !== undefined) {
    const byNum = shipments.find((item) => item.number === explicitLoadNumber);
    if (byNum) return { shipment: byNum, explicitLoadNumber };
    return { explicitLoadNumber };
  }

  const textUuid = extractUuid(`${record.title} ${record.message}`);
  if (textUuid) {
    const byUuid = shipments.find((item) => item.id.toLowerCase() === textUuid.toLowerCase());
    if (byUuid) return { shipment: byUuid, explicitLoadId: byUuid.id };
  }

  for (const shipment of shipments) {
    const loadName = shipment.name.trim().toLowerCase();
    const customer = shipment.customerName.trim().toLowerCase();
    if (
      (loadName.length >= 4 && combinedText.includes(loadName)) ||
      (customer.length >= 4 && customer !== "—" && combinedText.includes(customer))
    ) {
      return { shipment };
    }
  }

  // Không đoán lô theo vị trí: thông báo không nêu lô thì không gắn lô nào,
  // tránh mở nhầm lô hàng khi người dùng bấm vào thông báo.
  return {};
};
