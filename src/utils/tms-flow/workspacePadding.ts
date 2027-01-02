/** Khoảng trống quanh tuyến trên bản đồ chung của Điều phối, chừa chỗ cho chú thích, nút và thẻ tiến trình. */
import type { MapPadding } from "@/utils/tms-flow/focusCamera";

export const workspacePadding = (isStacked: boolean, hasProgress: boolean): MapPadding =>
  isStacked
    ? { bottom: 72, left: 40, right: 72, top: 56 }
    : { bottom: hasProgress ? 196 : 64, left: 72, right: 112, top: 104 };
