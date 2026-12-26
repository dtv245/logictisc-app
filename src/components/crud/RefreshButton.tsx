import { ReloadOutlined } from "@ant-design/icons";
import { Button, Tooltip } from "antd";
import { useTranslation } from "react-i18next";

interface RefreshButtonProps {
  isFetching: boolean;
  onClick: () => void;
}

/** Nút làm mới ở góc phải thẻ bảng; biểu tượng quay khi đang tải lại. */
export const RefreshButton = ({ isFetching, onClick }: RefreshButtonProps) => {
  const { t } = useTranslation();
  return (
    <Tooltip title={t("actions.refresh")}>
      <Button
        aria-label={t("actions.refresh")}
        icon={<ReloadOutlined aria-hidden spin={isFetching} />}
        onClick={onClick}
        type="text"
      />
    </Tooltip>
  );
};
