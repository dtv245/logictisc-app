/** Giao diện và ngôn ngữ của riêng người đang dùng, lưu trên trình duyệt này. */
import { Card, Flex, List, Segmented, Switch } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { PageHeader } from "@/components/ui/PageHeader";
import { TwoLineCell } from "@/components/ui/TwoLineCell";

const THEME_STORAGE_KEY = "logistics_theme";
const LANGUAGE_STORAGE_KEY = "logistics_language";
const TITLE_ID = "settings-title";
const LANGUAGES = [
  { label: "Tiếng Việt", value: "vi" },
  { label: "English", value: "en" },
  { label: "日本語", value: "ja" },
];

const readDarkMode = () => {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark";
  } catch {
    return false;
  }
};

export function SettingsPage() {
  const { i18n, t } = useTranslation();
  const [dark, setDark] = useState(readDarkMode);

  const changeTheme = (enabled: boolean) => {
    setDark(enabled);
    window.dispatchEvent(new CustomEvent("app-theme-change", { detail: enabled }));
  };
  const changeLanguage = (language: string) => {
    void i18n.changeLanguage(language);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Trình duyệt chặn lưu trữ thì ngôn ngữ chỉ đổi trong phiên này.
    }
  };

  return (
    <main aria-labelledby={TITLE_ID} className="resource-list-page">
      <PageHeader
        breadcrumb={[t("settings.title"), t("settings.general")]}
        id={TITLE_ID}
        showTitle
        summary={t("settings.description")}
        title={t("settings.general")}
      />
      <Card>
        <List className="related-list settings-list">
          <List.Item>
            <Flex align="center" flex={1} gap={16} justify="space-between" wrap>
              <TwoLineCell main={t("settings.language")} sub={t("settings.languageHelp")} />
              <Segmented
                aria-label={t("settings.language")}
                onChange={changeLanguage}
                options={LANGUAGES}
                value={i18n.language.split("-")[0]}
              />
            </Flex>
          </List.Item>
          <List.Item>
            <TwoLineCell main={t("settings.darkMode")} sub={t("settings.appearanceHelp")} />
            <Switch aria-label={t("settings.darkMode")} checked={dark} onChange={changeTheme} />
          </List.Item>
        </List>
      </Card>
    </main>
  );
}
