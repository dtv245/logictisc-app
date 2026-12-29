/**
 * Giữ lại trang nền trong `location.state` để mở ngăn tạo/sửa 680px phía trên trang hiện tại
 * mà không tải lại danh sách phía sau. Mở thẳng URL hoặc tải lại trang (F5) thì mở trang đầy đủ.
 */
import type { Location } from "react-router-dom";

/** Mã riêng của lần nạp trang hiện tại: `history.state` sống qua F5, mã này giúp nhận biết đã tải lại. */
const PAGE_LOAD_TOKEN = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export interface DrawerLocationState {
  backgroundLocation?: Location;
  drawerSession?: string;
}

export const readBackgroundLocation = (location: Location): Location | undefined => {
  const state = location.state as DrawerLocationState | null | undefined;
  if (!state?.backgroundLocation) return undefined;
  if (state.drawerSession && state.drawerSession !== PAGE_LOAD_TOKEN) return undefined;
  return state.backgroundLocation;
};

export const drawerLocationState = (location: Location): DrawerLocationState => ({
  backgroundLocation: readBackgroundLocation(location) ?? location,
  drawerSession: PAGE_LOAD_TOKEN,
});
