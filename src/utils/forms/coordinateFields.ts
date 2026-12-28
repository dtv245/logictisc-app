import type { FormInstance } from "antd";

import { isUsableCoordinate, type GeoCoordinate } from "@/utils/geo/routeEstimate";

export type CoordinateFieldNames = [latitude: string, longitude: string];

/** Tên ô vĩ độ và kinh độ. Tiền tố rỗng dành cho bản ghi chỉ có một vị trí, như bến bãi. */
export const coordinateFieldNames = (prefix: string): CoordinateFieldNames =>
  prefix ? [`${prefix}Latitude`, `${prefix}Longitude`] : ["latitude", "longitude"];

/**
 * Điền tọa độ tìm được theo địa chỉ mà không coi là người dùng đã sửa.
 *
 * `setFieldsValue` đánh dấu ô là đã chạm, nên tọa độ trung tâm tỉnh điền trước sẽ chặn
 * tọa độ chính xác tìm được sau đó. `setFieldValue` thì không.
 */
export const fillCoordinates = (
  form: Pick<FormInstance, "setFieldValue">,
  [latitudeField, longitudeField]: CoordinateFieldNames,
  { latitude, longitude }: GeoCoordinate,
) => {
  form.setFieldValue(latitudeField, latitude);
  form.setFieldValue(longitudeField, longitude);
};

/** Tọa độ đang có trên form; thiếu một nửa hoặc không dùng được thì coi như chưa có. */
export const readCoordinate = (values: Record<string, unknown>, prefix: string): GeoCoordinate | null => {
  const [latitudeField, longitudeField] = coordinateFieldNames(prefix);
  const latitude = values[latitudeField];
  const longitude = values[longitudeField];
  if (typeof latitude !== "number" || typeof longitude !== "number") return null;
  const coordinate = { latitude, longitude };
  return isUsableCoordinate(coordinate) ? coordinate : null;
};
