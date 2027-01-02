import type { Navigator } from "react-router-dom";

let bypassUntil = 0;

/** Bỏ qua cảnh báo rời trang cho lần chuyển hướng ngay sau khi lưu thành công (L-11). */
export const allowUnsavedNavigation = () => {
  bypassUntil = Date.now() + 1000;
};

/** Trả về true nếu chuyển hướng hiện tại đến từ thao tác lưu vừa thành công. */
export const consumeUnsavedNavigationBypass = (): boolean => {
  if (Date.now() <= bypassUntil) {
    bypassUntil = 0;
    return true;
  }
  return false;
};

/**
 * Chặn chuyển hướng nội bộ trên `navigator` của `BrowserRouter` khi form đang có thay đổi chưa lưu.
 * Giống cách làm của Refine `UnsavedChangesNotifier` nhưng uỷ quyền hộp thoại xác nhận cho caller.
 */
export const installNavigatorGuard = (
  navigator: Navigator,
  onNavigate: (proceed: () => void) => void,
): (() => void) => {
  const target = navigator as Navigator & {
    push: Navigator["push"];
    replace: Navigator["replace"];
    go: Navigator["go"];
  };
  const originalPush = target.push.bind(target);
  const originalReplace = target.replace.bind(target);
  const originalGo = target.go.bind(target);

  const intercept = <TArgs extends unknown[]>(proceed: (...args: TArgs) => void) => (...args: TArgs) => {
    onNavigate(() => proceed(...args));
  };

  Object.assign(target, {
    go: intercept(originalGo),
    push: intercept(originalPush),
    replace: intercept(originalReplace),
  });

  return () => {
    Object.assign(target, {
      go: originalGo,
      push: originalPush,
      replace: originalReplace,
    });
  };
};
