/** Danh sách kho bãi: bảng địa điểm bên trái, bản đồ đánh số bên phải. */
import { Button, Card } from "antd";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { TerminalsMap } from "@/components/map/TerminalsMap";
import { terminalColumns } from "@/components/terminals/columns";
import { TerminalCreateModal } from "@/components/terminals/TerminalCreateModal";
import { TerminalQuickView } from "@/components/terminals/TerminalQuickView";
import type { Terminal } from "@/types/terminals/terminal.types";

const MAP_HEIGHT = 440;

export const TerminalList = () => {
  const { t } = useTranslation();
  return (
    <ResourceListPage<Terminal>
      aside={({ openView, records, viewId }) => (
        <Card className="terminals-map-card" loading={!records} title={t("terminals.map.title")}>
          <TerminalsMap height={MAP_HEIGHT} onSelect={openView} selectedId={viewId} terminals={records ?? []} />
        </Card>
      )}
      cardTitle={t("terminals.listTitle")}
      columns={terminalColumns}
      headerButtons={() => (
        <TerminalCreateModal
          trigger={(show) => (
            <Button icon={<Plus />} onClick={show} type="primary">{t("terminals.create")}</Button>
          )}
        />
      )}
      quickView={(props) => <TerminalQuickView {...props} />}
      resource="terminals"
    />
  );
};
