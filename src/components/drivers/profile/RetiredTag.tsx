/** Nhãn của một mục đã ngưng dùng: vẫn còn trong hồ sơ để tra lại hoặc dùng lại. */
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";

export const RetiredTag = () => {
  const { t } = useTranslation();
  return <StatusTag label={t("driverProfile.values.retired")} />;
};
