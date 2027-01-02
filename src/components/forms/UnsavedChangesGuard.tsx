/**
 * Bộ chặn chuyển trang khi form đang có thay đổi chưa lưu (L-11, C-12).
 *
 * App dùng `BrowserRouter` nên `useBlocker` không chạy. Component này dùng cùng cách
 * chặn `UNSAFE_NavigationContext.navigator` của Refine `UnsavedChangesNotifier`, nhưng
 * hỏi người dùng bằng modal AntD (`crud.discard*`) thay vì `window.confirm`, đồng thời
 * gắn `beforeunload` khi đóng tab hoặc tải lại trình duyệt.
 */
import { useWarnAboutChange } from "@refinedev/core";
import { App } from "antd";
import { useContext, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { UNSAFE_NavigationContext, useLocation } from "react-router-dom";

import { consumeUnsavedNavigationBypass, installNavigatorGuard } from "@/utils/forms/unsavedGuardBypass";

export const UnsavedChangesGuard = () => {
  const { t } = useTranslation();
  const { modal } = App.useApp();
  const { pathname } = useLocation();
  const { setWarnWhen, warnWhen } = useWarnAboutChange();
  const { navigator } = useContext(UNSAFE_NavigationContext);
  const confirmingRef = useRef(false);

  // Khi chuyển trang xong, xóa cờ chưa lưu của màn cũ.
  useEffect(() => () => setWarnWhen(false), [pathname, setWarnWhen]);

  // Chặn đóng tab / reload trình duyệt khi có thay đổi chưa lưu.
  useEffect(() => {
    if (!warnWhen) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [warnWhen]);

  // Chặn chuyển trang nội bộ (menu, breadcrumb, nút Quay lại) bằng modal AntD.
  useEffect(() => {
    if (!warnWhen) return;
    return installNavigatorGuard(navigator, (proceed) => {
      if (consumeUnsavedNavigationBypass()) {
        setWarnWhen(false);
        proceed();
        return;
      }
      if (confirmingRef.current) return;
      confirmingRef.current = true;
      modal.confirm({
        cancelText: t("crud.discardCancel"),
        content: t("crud.discardContent"),
        okButtonProps: { danger: true },
        okText: t("crud.discardOk"),
        onCancel: () => {
          confirmingRef.current = false;
        },
        onOk: () => {
          confirmingRef.current = false;
          setWarnWhen(false);
          proceed();
        },
        title: t("crud.discardTitle"),
      });
    });
  }, [modal, navigator, setWarnWhen, t, warnWhen]);

  return null;
};
