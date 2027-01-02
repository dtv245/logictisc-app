/**
 * Khởi tạo React root và các global stylesheet của ứng dụng.
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "@/App";
import { forgetBrowserAiKeys } from "@/lib/forgetBrowserAiKeys";
import { initializeAppI18n, resolveSupportedLocale } from "@/locales";
import "@fontsource-variable/inter";
import "@refinedev/antd/dist/reset.css";
import "./styles/global.scss";
import "./styles/app.scss";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Không tìm thấy phần tử #root.");
}

forgetBrowserAiKeys();

const i18n = await initializeAppI18n({
  locale: resolveSupportedLocale(
    (() => {
      try { return window.localStorage.getItem("logistics_language") ?? "vi"; }
      catch { return "vi"; }
    })(),
  ),
  fallbackLocale: "en",
});

createRoot(rootElement).render(
  <StrictMode>
    <App i18n={i18n} />
  </StrictMode>,
);
