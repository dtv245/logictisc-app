import { CreateButton } from "@refinedev/antd";
import { useTranslation } from "react-i18next";

import { RefreshButton } from "@/components/crud/RefreshButton";
import { ResourceListToolbar } from "@/components/crud/ResourceListToolbar";
import { TerminalCardGrid } from "@/components/terminals/TerminalCardGrid";
import { TerminalCreateModal } from "@/components/terminals/TerminalCreateModal";
import { PageHeader } from "@/components/ui/PageHeader";
import { findNavTrail } from "@/config/navigation";
import { useTerminalList } from "@/hooks/terminals/useTerminalList";

const TerminalList = () => {
  const { t } = useTranslation();
  const navTrail = findNavTrail("terminals")?.map((key) => t(key));
  const {
    createAllowed,
    entityFilters,
    isFetching,
    isLoading,
    isMockPreview,
    listPagination,
    onRetry,
    queryError,
    refresh,
    terminals,
  } = useTerminalList();

  return (
    <div className="resource-list-page">
      <PageHeader
        breadcrumb={navTrail}
        extra={
          createAllowed ? (
            <TerminalCreateModal
              onCreated={refresh}
              trigger={(show) => (
                <CreateButton
                  onClick={(e) => {
                    e.preventDefault();
                    show();
                  }}
                />
              )}
            />
          ) : null
        }
        showTitle
        title={navTrail?.at(-1)}
      />
      <ResourceListToolbar
        controls={entityFilters.controls}
        filterValues={entityFilters.value}
        onFilterChange={entityFilters.setFilter}
        onFilterReset={entityFilters.reset}
        resource="terminals"
      />
      <div className="resource-list-card">
        {refresh ? (
          <div className="resource-list-card__bar">
            <RefreshButton isFetching={isFetching} onClick={refresh} />
          </div>
        ) : null}
        <TerminalCardGrid
          isLoading={isLoading}
          isMockPreview={isMockPreview}
          onRetry={onRetry}
          pagination={listPagination}
          queryError={queryError}
          terminals={terminals}
        />
      </div>
    </div>
  );
};

export { TerminalList };
