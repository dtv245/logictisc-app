/** Tên đơn khi người dùng để trống: backend bắt buộc có tên, nên app đặt theo tuyến. */
type RoutePlaces = Partial<Record<"originAddressCity" | "originAddressLine1" | "destinationAddressCity" | "destinationAddressLine1", unknown>>;

const firstText = (...values: unknown[]) =>
  values.find((value): value is string => typeof value === "string" && value.trim() !== "")?.trim();

export const loadRouteName = (values: RoutePlaces): string => {
  const from = firstText(values.originAddressCity, values.originAddressLine1);
  const to = firstText(values.destinationAddressCity, values.destinationAddressLine1);
  return from && to ? `${from} → ${to}` : "";
};
