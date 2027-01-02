import { useEffect, useMemo, useState, type ReactNode } from "react";

import { AntdLocaleProvider } from "@/components/layout/AntdLocaleProvider";
import { createAppTheme } from "@/config/appTheme";

const THEME_STORAGE_KEY = "logistics_theme";

/** Giữ lựa chọn sáng/tối của người dùng và đưa theme của app vào antd lẫn biến CSS. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(() => {
    try { return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark"; }
    catch { return false; }
  });
  const theme = useMemo(() => createAppTheme({ dark }), [dark]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    try { window.localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light"); } catch { /* storage may be disabled */ }
  }, [dark]);
  useEffect(() => {
    const onChange = (event: Event) => setDark((event as CustomEvent<boolean>).detail);
    window.addEventListener("app-theme-change", onChange);
    return () => window.removeEventListener("app-theme-change", onChange);
  }, []);
  return (
    <AntdLocaleProvider theme={theme}>
      <div className="app-theme-root">{children}</div>
    </AntdLocaleProvider>
  );
}
