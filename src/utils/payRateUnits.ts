/**
 * Đơn giá theo quãng đường: backend lưu tiền trên một DẶM, người dùng nhập và xem tiền trên một KM.
 *
 * Một dặm dài 1,609344 km nên đơn giá theo dặm lớn hơn: 3.000 đ/km = 4.828,032 đ/dặm.
 * Chỉ đổi nhãn mà không quy đổi thì chuyến 100 km trả thiếu gần 40%.
 */
import Decimal from "decimal.js";

import { KM_PER_MILE } from "@/utils/loads/loadUnits";

/** `perMileRate` của backend giữ tối đa 6 số lẻ. */
const RATE_DIGITS = 6;

export const perKmToPerMile = (perKm: Decimal.Value, digits = RATE_DIGITS): number =>
  new Decimal(perKm).times(KM_PER_MILE).toDecimalPlaces(digits, Decimal.ROUND_HALF_UP).toNumber();

export const perMileToPerKm = (perMile: Decimal.Value, digits = RATE_DIGITS): number =>
  new Decimal(perMile).div(KM_PER_MILE).toDecimalPlaces(digits, Decimal.ROUND_HALF_UP).toNumber();
