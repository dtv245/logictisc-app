/**
 * Hai cột bên của màn Điều phối. Từ 1440 mở được cả hai, hẹp hơn thì mỗi lúc một cột,
 * dưới 992 xếp dọc nên cột nào cũng hiện.
 */
import { useCallback, useMemo, useState } from "react";

import { useMediaQuery } from "@/hooks/ui/useMediaQuery";

export type PanelSide = "list" | "detail";

/** Cột vừa được người dùng mở hoặc thu, để con trỏ bàn phím đi theo. */
export interface PanelMove {
  side: PanelSide;
}

interface PanelState {
  both: Record<PanelSide, boolean>;
  move: PanelMove | null;
  only: PanelSide | null;
  view: string;
}

const openState = (view: string, hasSelection: boolean): PanelState => ({
  both: { detail: true, list: true },
  move: null,
  // Link đã chỉ đích danh một đơn hoặc một xe thì mở luôn phần chi tiết.
  only: hasSelection ? "detail" : "list",
  view,
});

export const useWorkspacePanels = (view: string, hasSelection: boolean) => {
  const isStacked = !useMediaQuery("(min-width: 992px)");
  const isWide = useMediaQuery("(min-width: 1440px)");
  const [stored, setState] = useState(() => openState(view, hasSelection));
  let state = stored;
  if (stored.view !== view) {
    state = { ...openState(view, hasSelection), both: stored.both };
    setState(state);
  }
  const { both, move, only } = state;

  const isOpen = useCallback(
    (side: PanelSide) => isStacked || (isWide ? both[side] : only === side),
    [both, isStacked, isWide, only],
  );
  const open = useCallback(
    (side: PanelSide) => {
      if (!isStacked && isOpen(side)) return;
      setState((current) => ({ ...current, both: { ...current.both, [side]: true }, move: { side }, only: side }));
    },
    [isOpen, isStacked],
  );
  const close = useCallback(
    (side: PanelSide) =>
      setState((current) => ({
        ...current,
        both: { ...current.both, [side]: false },
        move: { side },
        only: current.only === side ? null : current.only,
      })),
    [],
  );

  return useMemo(() => ({ close, isOpen, isStacked, move, open }), [close, isOpen, isStacked, move, open]);
};
