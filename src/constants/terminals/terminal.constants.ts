import type { TerminalType } from "@/types/terminals/terminal.types";

export const TERMINAL_TYPE_OPTIONS: Array<{ label: string; value: TerminalType }> = [
  { label: "Cảng biển", value: "SEA_PORT" },
  { label: "Ga đường sắt", value: "RAIL_TERMINAL" },
  { label: "Kho nội địa (ICD)", value: "INLAND_DEPOT" },
  { label: "Kho hàng không", value: "AIR_CARGO" },
  { label: "Cửa khẩu", value: "BORDER_CROSSING" },
];
