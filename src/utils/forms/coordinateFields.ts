import type { FormInstance } from "antd";

import type { GeoCoordinate } from "@/utils/routeEstimate";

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
