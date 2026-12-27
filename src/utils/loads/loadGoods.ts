/** Dòng hàng lúc tạo đơn: nhân số đo một kiện với số kiện, rồi cộng thành số đo của cả đơn. */
import type { LoadGoodsRow, LoadItemFormRow } from "@/types/loads/loadItems.types";

export const EMPTY_GOODS_ROW: LoadGoodsRow = { quantity: 1, unit: "PALLET" };

const round = (value: number, digits: number) => Number(value.toFixed(digits));
const isMeasured = (value: number | null | undefined): value is number => typeof value === "number" && value > 0;

/** Dòng người dùng chưa nhập gì thì bỏ qua, không bắt điền. */
export const isBlankGoodsRow = (row: LoadGoodsRow | undefined): boolean =>
  !row?.description?.trim() && !isMeasured(row?.kgEach) && !isMeasured(row?.m3Each);

const filledRows = (rows: readonly LoadGoodsRow[] | undefined) => (rows ?? []).filter((row) => !isBlankGoodsRow(row));
const lineTotal = (each: number | null | undefined, quantity: number | undefined, digits: number) =>
  isMeasured(each) ? round(each * (quantity ?? 1), digits) : null;

export const toItemRows = (rows: readonly LoadGoodsRow[] | undefined): LoadItemFormRow[] =>
  filledRows(rows).map(({ description, kgEach, m3Each, quantity, unit }) => ({
    ...(description ? { description } : {}),
    ...(quantity ? { quantity } : {}),
    ...(unit ? { unit } : {}),
    weightKg: lineTotal(kgEach, quantity, 2),
    volumeM3: lineTotal(m3Each, quantity, 3),
  }));

/** Còn một dòng chưa có số đo thì tổng là `null`: tổng thiếu sẽ làm xe bị xếp quá tải. */
const total = (values: (number | null | undefined)[], digits: number): number | null =>
  values.length > 0 && values.every(isMeasured) ? round(values.reduce<number>((sum, value) => sum + value, 0), digits) : null;

export const goodsTotals = (rows: readonly LoadGoodsRow[] | undefined) => {
  const items = toItemRows(rows);
  return {
    packages: items.reduce((sum, { quantity }) => sum + (quantity ?? 1), 0),
    weightKg: total(items.map(({ weightKg }) => weightKg), 2),
    volumeM3: total(items.map(({ volumeM3 }) => volumeM3), 3),
    /** Tên các dòng còn thiếu số kg. */
    withoutWeight: filledRows(rows).filter(({ kgEach }) => !isMeasured(kgEach)).map(({ description }) => description?.trim() ?? ""),
  };
};
